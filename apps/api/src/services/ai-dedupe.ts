import type { AppDB } from "../db";
import { conflict } from "../lib/errors";
import { raw } from "./credits-ledger";

/**
 * AMI-224: dedupe repeated identical AI requests so a retry never charges twice.
 * Key = `Idempotency-Key` header, else SHA-256 of the canonical body, scoped per user + feature.
 *  - same key, finished within `DEDUPE_TTL_MS` → replay the stored response (no AI, no credits)
 *  - same key while the first is still running → 409 conflict
 *  - the run throws → claim deleted, so a real retry runs again
 */
export const DEDUPE_TTL_MS = 60_000;
/** Pending claims older than this are treated as dead (worker killed mid-call). */
const PENDING_STALE_MS = 120_000;
/** Lazy sweep horizon. */
const SWEEP_MS = 10 * 60_000;

const hex = (buf: ArrayBuffer): string =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

/** Stable JSON (sorted keys) so `{a,b}` and `{b,a}` hash the same. */
export const canonicalJson = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`;
  }
  return JSON.stringify(value ?? null);
};

/**
 * `stateToken` (AMI-231): fingerprint of the data the answer depends on (plan / meal day). Mixed
 * into the body hash only: the same body after the plan changed is a new question. An explicit
 * `Idempotency-Key` stays a pure retry key (a retry of the same tap must replay, never charge twice).
 */
export const dedupeKeyOf = async (
  feature: string,
  idempotencyKey: string | null | undefined,
  body: unknown,
  stateToken?: string | null,
): Promise<string> => {
  const header = idempotencyKey?.trim();
  if (header) return `${feature}:idem:${header.slice(0, 200)}`;
  const hashed = stateToken ? { body, state: stateToken } : body;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonicalJson(hashed)));
  return `${feature}:body:${hex(digest)}`;
};

type Row = { status: string; response_json: string | null; created_at: number };

export type DedupeInput = {
  userId: string;
  feature: string;
  idempotencyKey?: string | null;
  body: unknown;
  /** See `dedupeKeyOf`. Set for features whose answer depends on mutable plan state. */
  stateToken?: string | null;
  nowMs?: number;
};

export const withAiDedupe = async <T>(db: AppDB, input: DedupeInput, run: () => Promise<T>): Promise<T> => {
  const d1 = raw(db);
  const now = input.nowMs ?? Date.now();
  const key = await dedupeKeyOf(input.feature, input.idempotencyKey, input.body, input.stateToken);

  await d1
    .prepare("DELETE FROM ai_request_dedupe WHERE user_id = ?1 AND created_at < ?2")
    .bind(input.userId, now - SWEEP_MS)
    .run();

  const existing = await d1
    .prepare("SELECT status, response_json, created_at FROM ai_request_dedupe WHERE user_id = ?1 AND dedupe_key = ?2")
    .bind(input.userId, key)
    .first<Row>();
  if (existing) {
    const age = now - existing.created_at;
    if (existing.status === "done" && age < DEDUPE_TTL_MS && existing.response_json) {
      return JSON.parse(existing.response_json) as T;
    }
    if (existing.status === "pending" && age < PENDING_STALE_MS) {
      throw conflict("Still working on that. Try again in a moment.");
    }
    // Compare-and-delete: only the exact row read above. A faster request may already have swept
    // it and claimed a fresh row; deleting by key alone would remove that claim and both would run
    // (and charge). Here the DELETE is a no-op and our INSERT below loses → 409.
    await d1
      .prepare("DELETE FROM ai_request_dedupe WHERE user_id = ?1 AND dedupe_key = ?2 AND created_at = ?3 AND status = ?4")
      .bind(input.userId, key, existing.created_at, existing.status)
      .run();
  }

  const claim = await d1
    .prepare(
      `INSERT INTO ai_request_dedupe (user_id, dedupe_key, feature, status, created_at)
       VALUES (?1, ?2, ?3, 'pending', ?4) ON CONFLICT DO NOTHING`,
    )
    .bind(input.userId, key, input.feature, now)
    .run();
  if ((claim.meta.changes ?? 0) !== 1) throw conflict("Still working on that. Try again in a moment.");

  let result: T;
  try {
    result = await run();
  } catch (err) {
    // Only our own pending claim (same created_at), never a newer one.
    await d1
      .prepare("DELETE FROM ai_request_dedupe WHERE user_id = ?1 AND dedupe_key = ?2 AND created_at = ?3 AND status = 'pending'")
      .bind(input.userId, key, now)
      .run()
      .catch(() => undefined);
    throw err;
  }
  await d1
    .prepare(
      "UPDATE ai_request_dedupe SET status = 'done', response_json = ?3, created_at = ?4 WHERE user_id = ?1 AND dedupe_key = ?2 AND created_at = ?5 AND status = 'pending'",
    )
    .bind(input.userId, key, JSON.stringify(result), Date.now(), now)
    .run()
    .catch((e) => console.warn("[ai-dedupe] store failed", e instanceof Error ? e.message : e));
  return result;
};
