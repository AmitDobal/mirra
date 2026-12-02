import type { EntitlementWrite } from "../lib/billing/entitlement-state";
import { effectiveStatus, stateFromSnapshot } from "../lib/billing/entitlement-state";
import { newId } from "../lib/id";
import type { SubscriptionReconciler } from "../ports/subscription-reconciler";

/**
 * D1 writes for RevenueCat-synced entitlements (AMI-218). The ONLY place (besides the dev-only
 * route) that writes `entitlements`; Pro is never granted from a client payload.
 */
export type EntitlementRowWrite = EntitlementWrite & {
  readonly userId: string;
  readonly rcAppUserId: string | null;
  readonly eventId: string;
  readonly eventType: string;
  readonly eventAtMs: number;
  readonly environment: string | null;
  readonly store: string | null;
};

/**
 * Upsert guarded by event time: an older event (out-of-order delivery) never overwrites a newer one,
 * even under concurrent deliveries, because the guard is inside the SQL.
 */
export const upsertEntitlementStmt = (d1: D1Database, w: EntitlementRowWrite, nowMs: number): D1PreparedStatement =>
  d1
    .prepare(
      `INSERT INTO entitlements (user_id, status, product_id, rc_app_user_id, expires_at, updated_at,
         last_event_id, last_event_type, last_event_at, environment, store, will_renew)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)
       ON CONFLICT(user_id) DO UPDATE SET
         status = excluded.status,
         product_id = coalesce(excluded.product_id, entitlements.product_id),
         rc_app_user_id = coalesce(excluded.rc_app_user_id, entitlements.rc_app_user_id),
         expires_at = excluded.expires_at,
         updated_at = excluded.updated_at,
         last_event_id = excluded.last_event_id,
         last_event_type = excluded.last_event_type,
         last_event_at = excluded.last_event_at,
         environment = coalesce(excluded.environment, entitlements.environment),
         store = coalesce(excluded.store, entitlements.store),
         will_renew = excluded.will_renew
       WHERE coalesce(entitlements.last_event_at, 0) <= excluded.last_event_at`,
    )
    .bind(
      w.userId,
      w.status,
      w.productId,
      w.rcAppUserId,
      w.expiresAtMs,
      nowMs,
      w.eventId,
      w.eventType,
      w.eventAtMs,
      w.environment,
      w.store,
      w.willRenew === null ? null : w.willRenew ? 1 : 0,
    );

export type PaymentEventInsert = {
  readonly id: string;
  readonly userId: string | null;
  readonly type: string;
  readonly payload: unknown;
  readonly eventAtMs: number | null;
  readonly environment: string | null;
  readonly appUserId: string | null;
  readonly outcome: string;
};

/** Plain INSERT (no OR IGNORE): a concurrent duplicate fails the whole batch → reported as duplicate. */
export const insertPaymentEventStmt = (d1: D1Database, e: PaymentEventInsert, nowMs: number): D1PreparedStatement =>
  d1
    .prepare(
      `INSERT INTO payment_events (id, user_id, type, payload_json, created_at, event_at, environment, app_user_id, outcome)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
    )
    .bind(e.id, e.userId, e.type, JSON.stringify(e.payload ?? {}), nowMs, e.eventAtMs, e.environment, e.appUserId, e.outcome);

export type EntitlementRow = {
  user_id: string;
  status: string;
  product_id: string | null;
  rc_app_user_id: string | null;
  expires_at: number | null;
  last_event_at: number | null;
  last_event_type: string | null;
  environment: string | null;
  store: string | null;
  will_renew: number | null;
};

export const readEntitlementRow = (d1: D1Database, userId: string): Promise<EntitlementRow | null> =>
  d1.prepare("SELECT * FROM entitlements WHERE user_id = ?1").bind(userId).first<EntitlementRow>();

export type ResyncResult =
  | { readonly configured: false }
  | { readonly configured: true; readonly status: string; readonly expiresAtMs: number | null; readonly changed: boolean };

/**
 * Pull the subscriber from RevenueCat REST and write it as truth-at-now. Used by admin re-sync,
 * the post-purchase client nudge, and TRANSFER webhooks. No RC entitlement + no local row = no write.
 */
export const resyncSubscription = async (
  d1: D1Database,
  reconciler: SubscriptionReconciler,
  userId: string,
  nowMs: number = Date.now(),
): Promise<ResyncResult> => {
  if (!reconciler.configured) return { configured: false };
  const snap = await reconciler.fetchSubscriber(userId);
  const current = await readEntitlementRow(d1, userId);
  const next = snap ? stateFromSnapshot(snap, nowMs) : null;
  if (!next && !current) return { configured: true, status: "none", expiresAtMs: null, changed: false };
  const write: EntitlementWrite = next ?? {
    status: "expired",
    expiresAtMs: current?.expires_at ?? nowMs,
    productId: current?.product_id ?? null,
    willRenew: false,
  };
  const ent = snap?.entitlement;
  const eventId = `reconcile:${newId()}`;
  const environment = ent?.isSandbox == null ? null : ent.isSandbox ? "SANDBOX" : "PRODUCTION";
  await d1.batch([
    upsertEntitlementStmt(
      d1,
      { ...write, userId, rcAppUserId: userId, eventId, eventType: "RECONCILE", eventAtMs: nowMs, environment, store: ent?.store?.toUpperCase() ?? null },
      nowMs,
    ),
    insertPaymentEventStmt(
      d1,
      { id: eventId, userId, type: "RECONCILE", payload: snap ?? {}, eventAtMs: nowMs, environment, appUserId: userId, outcome: "applied" },
      nowMs,
    ),
  ]);
  const changed = current?.status !== write.status || current?.expires_at !== write.expiresAtMs;
  return { configured: true, status: write.status, expiresAtMs: write.expiresAtMs, changed };
};

export type SubscriptionSnapshot = {
  readonly status: string;
  readonly storedStatus: string | null;
  readonly productId: string | null;
  readonly expiresAtMs: number | null;
  readonly willRenew: boolean | null;
  readonly environment: string | null;
  readonly store: string | null;
  readonly lastEventType: string | null;
  readonly lastEventAtMs: number | null;
  readonly recentEvents: ReadonlyArray<{ id: string; type: string; outcome: string | null; eventAtMs: number | null; createdAtMs: number }>;
};

/** Read model for the admin console (AdminOps RPC): state + last 10 RevenueCat events. */
export const getSubscriptionSnapshot = async (d1: D1Database, userId: string, nowMs = Date.now()): Promise<SubscriptionSnapshot> => {
  const row = await readEntitlementRow(d1, userId);
  const events = await d1
    .prepare(
      `SELECT id, type, outcome, event_at, created_at FROM payment_events
       WHERE user_id = ?1 ORDER BY created_at DESC LIMIT 10`,
    )
    .bind(userId)
    .all<{ id: string; type: string; outcome: string | null; event_at: number | null; created_at: number }>();
  return {
    status: effectiveStatus(row?.status, row?.expires_at ?? null, nowMs),
    storedStatus: row?.status ?? null,
    productId: row?.product_id ?? null,
    expiresAtMs: row?.expires_at ?? null,
    willRenew: row?.will_renew == null ? null : row.will_renew === 1,
    environment: row?.environment ?? null,
    store: row?.store ?? null,
    lastEventType: row?.last_event_type ?? null,
    lastEventAtMs: row?.last_event_at ?? null,
    recentEvents: (events.results ?? []).map((e) => ({
      id: e.id,
      type: e.type,
      outcome: e.outcome,
      eventAtMs: e.event_at,
      createdAtMs: e.created_at,
    })),
  };
};
