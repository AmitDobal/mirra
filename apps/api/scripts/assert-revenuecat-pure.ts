/**
 * AMI-218 pure checks (no D1): event → state table, REST snapshot → state, bearer compare.
 * Imported by `assert-revenuecat.ts` (shares its pass/fail counter).
 */
import { bearerMatches } from "../src/lib/billing/bearer";
import { candidateUserIds, effectiveStatus, mapEvent, stateFromSnapshot } from "../src/lib/billing/entitlement-state";
import type { RevenueCatEvent } from "../src/lib/billing/revenuecat-schema";

type Check = (ok: boolean, label: string, detail?: string) => void;

const NOW = 1_800_000_000_000;
const DAY = 86_400_000;
const ev = (type: string, extra: Partial<RevenueCatEvent> = {}): RevenueCatEvent =>
  ({ id: "x", type, app_user_id: "u", expiration_at_ms: NOW + DAY, period_type: "NORMAL", ...extra }) as RevenueCatEvent;

const statusOf = (e: RevenueCatEvent): string => {
  const p = mapEvent(e, NOW);
  return p.action === "set" ? p.write.status : p.action;
};

export const runRevenueCatPure = async (check: Check): Promise<void> => {
  const table: Array<[string, RevenueCatEvent, string]> = [
    ["INITIAL_PURCHASE", ev("INITIAL_PURCHASE"), "active"],
    ["INITIAL_PURCHASE trial", ev("INITIAL_PURCHASE", { period_type: "TRIAL" }), "trial"],
    ["RENEWAL", ev("RENEWAL"), "active"],
    ["PRODUCT_CHANGE", ev("PRODUCT_CHANGE"), "active"],
    ["CANCELLATION future expiry", ev("CANCELLATION"), "active"],
    ["CANCELLATION refund (past expiry)", ev("CANCELLATION", { expiration_at_ms: NOW - 1 }), "expired"],
    ["UNCANCELLATION", ev("UNCANCELLATION"), "active"],
    ["BILLING_ISSUE + grace", ev("BILLING_ISSUE", { grace_period_expiration_at_ms: NOW + DAY }), "grace"],
    ["BILLING_ISSUE no grace, past expiry", ev("BILLING_ISSUE", { expiration_at_ms: NOW - 1 }), "expired"],
    ["EXPIRATION", ev("EXPIRATION"), "expired"],
    ["SUBSCRIPTION_PAUSED", ev("SUBSCRIPTION_PAUSED"), "active"],
    ["TRANSFER", ev("TRANSFER", { transferred_from: ["a"], transferred_to: ["b"] }), "transfer"],
    ["lowercase type", ev("renewal"), "active"],
    ["TEST", ev("TEST"), "ignore"],
    ["NON_RENEWING_PURCHASE", ev("NON_RENEWING_PURCHASE"), "ignore"],
    ["other entitlement", ev("RENEWAL", { entitlement_ids: ["gold"] }), "ignore"],
    ["delayed INITIAL_PURCHASE already expired", ev("INITIAL_PURCHASE", { expiration_at_ms: NOW - DAY }), "expired"],
  ];
  for (const [label, e, want] of table) {
    const got = statusOf(e);
    check(got === want, `map ${label} → ${want}`, got);
  }
  const cancel = mapEvent(ev("CANCELLATION"), NOW);
  check(cancel.action === "set" && cancel.write.willRenew === false, "CANCELLATION sets willRenew=false");
  const change = mapEvent(ev("PRODUCT_CHANGE", { product_id: "old", new_product_id: "new" }), NOW);
  check(change.action === "set" && change.write.productId === "new", "PRODUCT_CHANGE uses new_product_id");
  check(
    JSON.stringify(candidateUserIds(ev("RENEWAL", { app_user_id: "$RCAnonymousID:1", original_app_user_id: "m1", aliases: ["m1", "m2"] }))) === '["m1","m2"]',
    "candidate ids drop anonymous + duplicates",
  );

  const snap = (e: Record<string, unknown> | null) =>
    stateFromSnapshot({ appUserId: "u", entitlement: e === null ? null : ({ productId: "p", expiresAtMs: NOW + DAY, gracePeriodExpiresAtMs: null, periodType: "normal", isSandbox: false, store: "app_store", willRenew: true, billingIssue: false, ...e } as never) }, NOW);
  check(snap(null) === null, "snapshot: no entitlement → null");
  check(snap({})?.status === "active", "snapshot: live → active");
  check(snap({ periodType: "trial" })?.status === "trial", "snapshot: trial → trial");
  check(snap({ expiresAtMs: NOW - 1 })?.status === "expired", "snapshot: past → expired");
  check(snap({ billingIssue: true, gracePeriodExpiresAtMs: NOW + DAY })?.status === "grace", "snapshot: billing issue in grace → grace");
  check(snap({ expiresAtMs: null })?.status === "active", "snapshot: null expiry (lifetime) → active");

  check(effectiveStatus("active", NOW - 1, NOW) === "expired", "effectiveStatus: past-expiry active → expired");
  check(effectiveStatus("grace", NOW + 1, NOW) === "grace" && effectiveStatus(null, null, NOW) === "none", "effectiveStatus: live grace / missing row");

  check(await bearerMatches("Bearer s3cret", "s3cret"), "bearer: exact match");
  check(await bearerMatches("s3cret", "s3cret"), "bearer: raw token (RevenueCat sends header verbatim)");
  check(!(await bearerMatches("Bearer s3cre", "s3cret")), "bearer: prefix mismatch rejected");
  check(!(await bearerMatches("Bearer ", "")), "bearer: empty secret never matches");
  check(!(await bearerMatches(null, "s3cret")), "bearer: missing header rejected");
};
