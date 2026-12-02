import type { SubscriberSnapshot } from "../../ports/subscription-reconciler";
import type { RevenueCatEvent } from "./revenuecat-schema";

/**
 * Pure RevenueCat → Mirra entitlement mapping (AMI-218). No I/O, so every event type is
 * unit-tested in `scripts/assert-revenuecat.ts`. Pro = trial | active | grace (see ai-budget).
 */
export type EntitlementState = "trial" | "active" | "grace" | "expired";

export type EntitlementWrite = {
  readonly status: EntitlementState;
  readonly expiresAtMs: number | null;
  readonly productId: string | null;
  readonly willRenew: boolean | null;
};

export type EventPlan =
  | { readonly action: "set"; readonly write: EntitlementWrite }
  | { readonly action: "transfer"; readonly from: readonly string[]; readonly to: readonly string[] }
  | { readonly action: "ignore"; readonly reason: string };

export const DEFAULT_ENTITLEMENT_ID = "pro";

/** Entitled until `expiration_at_ms` (auto-renew may be off). */
const UNTIL_EXPIRY = new Set([
  "INITIAL_PURCHASE",
  "RENEWAL",
  "PRODUCT_CHANGE",
  "UNCANCELLATION",
  "CANCELLATION",
  "SUBSCRIPTION_PAUSED",
  "SUBSCRIPTION_EXTENDED",
  "TEMPORARY_ENTITLEMENT_GRANT",
  "REFUND_REVERSED",
]);

/** Auto-renew is off after these (still entitled until expiry). */
const RENEW_OFF = new Set(["CANCELLATION", "SUBSCRIPTION_PAUSED"]);

const ANON_PREFIX = "$RCAnonymousID:";

/** Drop RevenueCat anonymous ids and duplicates; Mirra ids come from `Purchases.logIn(userId)`. */
export const knownIds = (ids: ReadonlyArray<string | null | undefined>): string[] => [
  ...new Set(ids.filter((id): id is string => !!id && !id.startsWith(ANON_PREFIX))),
];

/** Candidate Mirra user ids for an event, most specific first. */
export const candidateUserIds = (e: RevenueCatEvent): string[] =>
  knownIds([e.app_user_id, e.original_app_user_id, ...(e.aliases ?? [])]);

const touchesEntitlement = (e: RevenueCatEvent, entitlementId: string): boolean => {
  if (e.entitlement_ids) return e.entitlement_ids.includes(entitlementId);
  if (e.entitlement_id) return e.entitlement_id === entitlementId;
  return true; // field absent (older payloads, TRANSFER): Mirra sells one entitlement.
};

const liveStatus = (periodType: string | null | undefined): EntitlementState =>
  periodType?.toUpperCase() === "TRIAL" ? "trial" : "active";

export const mapEvent = (
  e: RevenueCatEvent,
  nowMs: number,
  entitlementId: string = DEFAULT_ENTITLEMENT_ID,
): EventPlan => {
  const type = e.type.toUpperCase();
  if (type === "TRANSFER") {
    return { action: "transfer", from: knownIds(e.transferred_from ?? []), to: knownIds(e.transferred_to ?? []) };
  }
  if (!touchesEntitlement(e, entitlementId)) return { action: "ignore", reason: "other_entitlement" };
  const exp = e.expiration_at_ms ?? null;
  const productId = (type === "PRODUCT_CHANGE" ? e.new_product_id : null) ?? e.product_id ?? null;

  if (UNTIL_EXPIRY.has(type)) {
    // Refunds arrive as CANCELLATION with expiration = refund time (past) → expired.
    const live = exp === null || exp > nowMs;
    const willRenew = RENEW_OFF.has(type) ? false : type === "TEMPORARY_ENTITLEMENT_GRANT" ? null : live;
    return {
      action: "set",
      write: { status: live ? liveStatus(e.period_type) : "expired", expiresAtMs: exp, productId, willRenew },
    };
  }
  if (type === "BILLING_ISSUE") {
    const grace = e.grace_period_expiration_at_ms ?? null;
    if (grace !== null && grace > nowMs) {
      return { action: "set", write: { status: "grace", expiresAtMs: grace, productId, willRenew: true } };
    }
    // No store grace period: Apple keeps retrying billing but access stops at expiry.
    const live = exp !== null && exp > nowMs;
    return {
      action: "set",
      write: { status: live ? liveStatus(e.period_type) : "expired", expiresAtMs: exp, productId, willRenew: true },
    };
  }
  if (type === "EXPIRATION") {
    return { action: "set", write: { status: "expired", expiresAtMs: exp ?? nowMs, productId, willRenew: false } };
  }
  return { action: "ignore", reason: `unhandled_type:${type}` };
};

/** RevenueCat REST snapshot → state. null = no entitlement record (caller decides none vs expired). */
export const stateFromSnapshot = (snap: SubscriberSnapshot, nowMs: number): EntitlementWrite | null => {
  const ent = snap.entitlement;
  if (!ent) return null;
  const grace = ent.gracePeriodExpiresAtMs;
  const base = { productId: ent.productId, willRenew: ent.willRenew };
  if (ent.billingIssue && grace !== null && grace > nowMs) {
    return { ...base, status: "grace", expiresAtMs: grace };
  }
  if (ent.expiresAtMs === null || ent.expiresAtMs > nowMs) {
    return { ...base, status: liveStatus(ent.periodType), expiresAtMs: ent.expiresAtMs };
  }
  if (grace !== null && grace > nowMs) return { ...base, status: "grace", expiresAtMs: grace };
  return { ...base, status: "expired", expiresAtMs: ent.expiresAtMs };
};

const PRO = new Set(["trial", "active", "grace"]);

/**
 * What the client sees: a Pro row whose expiry passed (missed / late EXPIRATION webhook)
 * reads as `expired`, matching `getEntitlementTier`.
 */
export const effectiveStatus = (status: string | null | undefined, expiresAtMs: number | null, nowMs: number): string => {
  if (!status) return "none";
  if (PRO.has(status) && expiresAtMs !== null && expiresAtMs < nowMs) return "expired";
  return status;
};
