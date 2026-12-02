import { candidateUserIds, mapEvent, type EntitlementWrite } from "../lib/billing/entitlement-state";
import type { RevenueCatEvent } from "../lib/billing/revenuecat-schema";
import type { SubscriptionReconciler } from "../ports/subscription-reconciler";
import {
  insertPaymentEventStmt,
  readEntitlementRow,
  resyncSubscription,
  upsertEntitlementStmt,
  type PaymentEventInsert,
} from "./entitlement-sync";

/**
 * RevenueCat webhook processor (AMI-218). Idempotent on `event.id` (payment_events PK).
 * Every outcome returns normally (route answers 200) so RevenueCat does not retry events we
 * deliberately skipped; only a D1 failure throws (500 → RevenueCat retries, nothing half-written).
 */
export type WebhookOutcome = "applied" | "duplicate" | "stale" | "unknown_user" | "ignored" | "sandbox_ignored";

export type WebhookDeps = {
  readonly d1: D1Database;
  readonly reconciler: SubscriptionReconciler;
  readonly entitlementId: string;
  readonly ignoreSandbox: boolean;
  readonly nowMs?: number;
};

const isDuplicate = async (d1: D1Database, id: string): Promise<boolean> =>
  (await d1.prepare("SELECT 1 AS x FROM payment_events WHERE id = ?1").bind(id).first()) !== null;

/** First candidate id that is a real Mirra user (logIn(userId) makes app_user_id = users.id). */
const resolveUsers = async (d1: D1Database, ids: readonly string[]): Promise<string[]> => {
  if (ids.length === 0) return [];
  const marks = ids.map((_, i) => `?${i + 1}`).join(", ");
  const rows = await d1
    .prepare(`SELECT id FROM users WHERE id IN (${marks})`)
    .bind(...ids)
    .all<{ id: string }>();
  const found = new Set((rows.results ?? []).map((r) => r.id));
  return ids.filter((id) => found.has(id));
};

const isUniqueViolation = (err: unknown): boolean => /UNIQUE|constraint/i.test(String((err as Error)?.message ?? err));

export const processRevenueCatEvent = async (deps: WebhookDeps, event: RevenueCatEvent): Promise<WebhookOutcome> => {
  const { d1 } = deps;
  const now = deps.nowMs ?? Date.now();
  if (await isDuplicate(d1, event.id)) return "duplicate";

  const eventAt = event.event_timestamp_ms ?? now;
  const environment = event.environment?.toUpperCase() ?? null;
  const base: Omit<PaymentEventInsert, "outcome" | "userId"> = {
    id: event.id,
    type: event.type.toUpperCase(),
    payload: event,
    eventAtMs: eventAt,
    environment,
    appUserId: event.app_user_id ?? null,
  };

  /** Write the event row (+ optional entitlement statements) in ONE batch. */
  const commit = async (outcome: WebhookOutcome, userId: string | null, extra: D1PreparedStatement[] = []): Promise<WebhookOutcome> => {
    try {
      await d1.batch([insertPaymentEventStmt(d1, { ...base, userId, outcome }, now), ...extra]);
      return outcome;
    } catch (err) {
      if (isUniqueViolation(err) && (await isDuplicate(d1, event.id))) return "duplicate";
      throw err;
    }
  };

  if (environment === "SANDBOX" && deps.ignoreSandbox) return commit("sandbox_ignored", null);

  const plan = mapEvent(event, now, deps.entitlementId);
  if (plan.action === "ignore") return commit("ignored", null);

  const row = (userId: string, write: EntitlementWrite) =>
    upsertEntitlementStmt(
      d1,
      {
        ...write,
        userId,
        rcAppUserId: event.app_user_id ?? userId,
        eventId: event.id,
        eventType: base.type,
        eventAtMs: eventAt,
        environment,
        store: event.store?.toUpperCase() ?? null,
      },
      now,
    );

  if (plan.action === "set") {
    const [userId] = await resolveUsers(d1, candidateUserIds(event));
    if (!userId) {
      console.warn("[revenuecat] unknown app_user_id", { eventId: event.id, type: base.type, appUserId: event.app_user_id });
      return commit("unknown_user", null);
    }
    const current = await readEntitlementRow(d1, userId);
    if (current?.last_event_at != null && current.last_event_at > eventAt) return commit("stale", userId);
    return commit("applied", userId, [row(userId, plan.write)]);
  }

  // TRANSFER: the purchase moved to another Mirra account (restore on a different login).
  const [fromUsers, toUsers] = await Promise.all([resolveUsers(d1, plan.from), resolveUsers(d1, plan.to)]);
  if (toUsers.length === 0 && fromUsers.length === 0) {
    console.warn("[revenuecat] transfer between unknown users", { eventId: event.id });
    return commit("unknown_user", null);
  }
  const source = fromUsers.length ? await readEntitlementRow(d1, fromUsers[0]!) : null;
  const stmts: D1PreparedStatement[] = [];
  if (source) {
    const moved: EntitlementWrite = {
      status: source.status as EntitlementWrite["status"],
      expiresAtMs: source.expires_at,
      productId: source.product_id,
      willRenew: source.will_renew == null ? null : source.will_renew === 1,
    };
    for (const to of toUsers) stmts.push(row(to, moved));
  }
  for (const from of fromUsers) {
    stmts.push(row(from, { status: "expired", expiresAtMs: now, productId: source?.product_id ?? null, willRenew: false }));
  }
  const outcome = await commit("applied", toUsers[0] ?? fromUsers[0] ?? null, stmts);
  if (outcome === "applied" && deps.reconciler.configured) {
    // Truth-at-now for the receiving account (covers a source row we never had).
    for (const to of toUsers) {
      await resyncSubscription(d1, deps.reconciler, to, now + 1).catch((err) =>
        console.warn("[revenuecat] transfer reconcile failed", { to, message: String(err) }),
      );
    }
  }
  return outcome;
};
