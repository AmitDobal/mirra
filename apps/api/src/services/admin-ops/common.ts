/**
 * AMI-216: shared plumbing for AdminOps services (contract: docs/03-engineering/admin-ops.md).
 * Services are plain `(deps, input) => Result` functions so scripts/assert-admin-ops.ts can run
 * them on an in-memory D1. Nothing here imports `cloudflare:workers`.
 */
import { z } from "zod";
import { eq } from "drizzle-orm";

import type { AppDB } from "../../db";
import { users } from "../../db/schema";
import type { MirraEnv } from "../../env";
import { newId } from "../../lib/id";
import { authorizeActor, TOKEN_ERROR_MESSAGES, type Actor } from "../../lib/admin-ops/actor-token";
import { ADMIN_REASON_MAX, ADMIN_REASON_MIN, roleMay } from "../../lib/admin-ops/policy";
import type { ObjectStore } from "../../ports/object-store";
import type { SubscriptionReconciler } from "../../ports/subscription-reconciler";
import { raw } from "../credits-ledger";

export type AdminOpsDeps = {
  db: AppDB;
  env: Pick<MirraEnv, "ADMIN_RPC_SIGNING_SECRET" | "AI_CREDITS_MODE" | "AI_CREDITS_FREE_GRANT" | "AI_CREDITS_PRO_GRANT">;
  /** Ports + adapters: chosen by `getObjectStore(env)` in the entrypoint, never R2 directly. */
  store: ObjectStore;
  /** Ports + adapters: `getSubscriptionReconciler(env)` (RevenueCat REST, or the stub when no key). */
  reconciler: SubscriptionReconciler;
  now: () => number;
};

export type OpsError = { ok: false; code: string; message: string };
export type OpsResult<T> = ({ ok: true } & T) | OpsError;

export const opsError = (code: string, message: string): OpsError => ({ ok: false, code, message });

export const userIdSchema = z.string().trim().min(1).max(120);
export const reasonSchema = z.string().trim().min(ADMIN_REASON_MIN).max(ADMIN_REASON_MAX);

/** First zod issue as a readable refusal (never echoes the raw input). */
export const invalid = (err: z.ZodError): OpsError =>
  opsError("invalid_input", `Invalid ${err.issues[0]?.path.join(".") || "input"}: ${err.issues[0]?.message ?? "bad value"}`);

/**
 * Token (signature, act, tgt, nonce) -> role allowed for `act` -> target user exists.
 * Returns the verified actor or a refusal the console shows as is.
 */
export const authorizeFor = async (
  deps: AdminOpsDeps,
  input: { act: string; userId: string; actor: unknown },
): Promise<{ ok: true; actor: Actor } | OpsError> => {
  const auth = await authorizeActor(deps.db, deps.env.ADMIN_RPC_SIGNING_SECRET, input.actor, {
    act: input.act,
    tgt: input.userId,
    now: deps.now(),
  });
  if (!auth.ok) return opsError(auth.code, TOKEN_ERROR_MESSAGES[auth.code]);
  if (!roleMay(auth.actor.role, input.act)) return opsError("forbidden_role", `Role ${auth.actor.role} may not call ${input.act}.`);
  const [user] = await deps.db.select({ id: users.id }).from(users).where(eq(users.id, input.userId)).limit(1);
  if (!user) return opsError("not_found", "No user with that id.");
  return auth;
};

/**
 * Append an `audit_log` row. Holds the admin id + role + reason, never emails or tokens.
 * `userId` null for account deletion (the delete wipes rows keyed by the user).
 */
export const auditStatement = (
  db: AppDB,
  input: { userId: string | null; action: string; actor: Actor; meta: Record<string, unknown>; now: number; onlyIfLedgerId?: string },
): D1PreparedStatement => {
  const d1 = raw(db);
  const meta = JSON.stringify({ by: input.actor.adminId, role: input.actor.role, ...input.meta });
  const guard = input.onlyIfLedgerId ? " WHERE EXISTS (SELECT 1 FROM ai_credit_ledger WHERE id = ?6)" : "";
  return d1
    .prepare(`INSERT INTO audit_log (id, user_id, action, meta_json, created_at) SELECT ?1, ?2, ?3, ?4, ?5${guard}`)
    .bind(newId(), input.userId, input.action, meta, input.now, ...(input.onlyIfLedgerId ? [input.onlyIfLedgerId] : []));
};

export const writeAudit = async (db: AppDB, input: Parameters<typeof auditStatement>[1]): Promise<void> => {
  await auditStatement(db, input).run();
};
