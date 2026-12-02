import { RevenueCatSubscriberSchema } from "../lib/billing/revenuecat-schema";
import type { SubscriberSnapshot, SubscriptionReconciler } from "../ports/subscription-reconciler";

const RC_API = "https://api.revenuecat.com/v1";
const TIMEOUT_MS = 5_000;

const toMs = (iso: string | null | undefined): number | null => {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : null;
};

/**
 * RevenueCat REST v1 `GET /subscribers/{app_user_id}` with the secret key (`sk_…`).
 * Note: RevenueCat creates an empty subscriber for unknown ids (harmless; entitlement null).
 */
export const createRevenueCatReconciler = (
  secretKey: string,
  entitlementId: string,
  fetchImpl: typeof fetch = fetch,
): SubscriptionReconciler => ({
  configured: true,
  fetchSubscriber: async (appUserId: string): Promise<SubscriberSnapshot | null> => {
    const res = await fetchImpl(`${RC_API}/subscribers/${encodeURIComponent(appUserId)}`, {
      headers: { Authorization: `Bearer ${secretKey}`, Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`RevenueCat subscribers ${res.status}`);
    const parsed = RevenueCatSubscriberSchema.parse(await res.json());
    const ent = parsed.subscriber.entitlements[entitlementId];
    if (!ent) return { appUserId, entitlement: null };
    const productId = ent.product_identifier ?? null;
    const sub = productId ? parsed.subscriber.subscriptions[productId] : undefined;
    const billingIssue = Boolean(sub?.billing_issues_detected_at);
    return {
      appUserId,
      entitlement: {
        productId,
        expiresAtMs: toMs(ent.expires_date),
        gracePeriodExpiresAtMs: toMs(ent.grace_period_expires_date ?? sub?.grace_period_expires_date),
        periodType: sub?.period_type ?? null,
        isSandbox: sub?.is_sandbox ?? null,
        store: sub?.store ?? null,
        willRenew: sub ? !sub.unsubscribe_detected_at && !billingIssue : null,
        billingIssue,
      },
    };
  },
});
