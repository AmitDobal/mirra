/**
 * AMI-216: account-level admin writes. Each one is authorised by a signed actor token
 * (common.ts `authorizeFor`) and leaves an `audit_log` row.
 *  - resetOnboarding: clears `profiles.onboarding_completed_at`; the app sends the user back through
 *    the funnel and `PUT /v1/onboarding` accepts fresh answers (no `reset: true` needed).
 *  - setSuspended: flips `users.banned`; suspending also deletes the user's sessions so every token
 *    dies now. `requireAuth` refuses banned users (403 account_suspended), so a new sign-in is useless.
 *  - deleteAccount: the same `deleteAccount` service as `DELETE /v1/me` (R2 media via the ObjectStore
 *    port, D1 rows, sessions). Owner only (policy.ts). Does not cancel an App Store subscription.
 */
import { eq } from "drizzle-orm";
import { z } from "zod";

import { profiles, sessions, users } from "../../db/schema";
import { deleteAccount as deleteAccountService } from "../account-deletion";
import { auditStatement, authorizeFor, invalid, reasonSchema, userIdSchema, writeAudit, type AdminOpsDeps, type OpsResult } from "./common";

const base = { userId: userIdSchema, reason: reasonSchema, actor: z.string() };

export const ResetOnboardingSchema = z.object(base);
export const SetSuspendedSchema = z.object({ ...base, suspended: z.boolean() });
export const DeleteAccountSchema = z.object({ ...base, confirmUserId: userIdSchema });

export type ResetOnboardingResult = OpsResult<{ wasCompleted: boolean }>;
export type SetSuspendedResult = OpsResult<{ suspended: boolean; changed: boolean; sessionsRevoked: number }>;
export type DeleteAccountResult = OpsResult<{ mediaKeys: number }>;

export const resetOnboarding = async (deps: AdminOpsDeps, input: unknown): Promise<ResetOnboardingResult> => {
  const parsed = ResetOnboardingSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { userId, reason, actor } = parsed.data;
  const auth = await authorizeFor(deps, { act: "resetOnboarding", userId, actor });
  if (!auth.ok) return auth;

  const now = deps.now();
  const [profile] = await deps.db
    .select({ completedAt: profiles.onboardingCompletedAt })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);
  const wasCompleted = profile?.completedAt != null;
  await deps.db.batch([
    deps.db.update(profiles).set({ onboardingCompletedAt: null, updatedAt: new Date(now) }).where(eq(profiles.userId, userId)),
  ]);
  await writeAudit(deps.db, { userId, action: "admin.onboarding_reset", actor: auth.actor, meta: { reason, wasCompleted }, now });
  return { ok: true, wasCompleted };
};

export const setSuspended = async (deps: AdminOpsDeps, input: unknown): Promise<SetSuspendedResult> => {
  const parsed = SetSuspendedSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { userId, suspended, reason, actor } = parsed.data;
  const auth = await authorizeFor(deps, { act: suspended ? "suspendUser" : "unsuspendUser", userId, actor });
  if (!auth.ok) return auth;

  const now = deps.now();
  const [user] = await deps.db.select({ banned: users.banned }).from(users).where(eq(users.id, userId)).limit(1);
  const changed = Boolean(user?.banned) !== suspended;
  const live = suspended ? await deps.db.select({ id: sessions.id }).from(sessions).where(eq(sessions.userId, userId)) : [];
  await deps.db.batch([
    deps.db.update(users).set({ banned: suspended, updatedAt: new Date(now) }).where(eq(users.id, userId)),
    // Suspend = sign out everywhere. Unsuspend leaves sessions alone (there are none left).
    ...(suspended ? [deps.db.delete(sessions).where(eq(sessions.userId, userId))] : []),
  ]);
  await auditStatement(deps.db, {
    userId,
    action: suspended ? "admin.user_suspend" : "admin.user_unsuspend",
    actor: auth.actor,
    meta: { reason, changed, sessionsRevoked: live.length },
    now,
  }).run();
  return { ok: true, suspended, changed, sessionsRevoked: live.length };
};

export const deleteAccount = async (deps: AdminOpsDeps, input: unknown): Promise<DeleteAccountResult> => {
  const parsed = DeleteAccountSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { userId, confirmUserId, reason, actor } = parsed.data;
  // Typed confirmation: the console makes the admin paste the id again.
  if (confirmUserId !== userId) return { ok: false, code: "confirm_mismatch", message: "The confirmation id does not match." };
  const auth = await authorizeFor(deps, { act: "deleteAccount", userId, actor });
  if (!auth.ok) return auth;

  const now = deps.now();
  const { mediaKeys } = await deleteAccountService(deps.db, deps.store, userId);
  // user_id null: the row must outlive the account. The opaque id in meta is not personal data.
  await writeAudit(deps.db, { userId: null, action: "admin.account_delete", actor: auth.actor, meta: { reason, target: userId, mediaKeys }, now });
  return { ok: true, mediaKeys };
};
