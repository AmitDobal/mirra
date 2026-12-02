import { createRevenueCatReconciler } from "../adapters/revenuecat-subscription-reconciler";
import type { MirraEnv } from "../env";
import { stubSubscriptionReconciler, type SubscriptionReconciler } from "../ports/subscription-reconciler";
import { DEFAULT_ENTITLEMENT_ID } from "./billing/entitlement-state";

export const entitlementIdOf = (env: Pick<MirraEnv, "REVENUECAT_ENTITLEMENT_ID">): string =>
  env.REVENUECAT_ENTITLEMENT_ID?.trim() || DEFAULT_ENTITLEMENT_ID;

/** RevenueCat REST when `REVENUECAT_SECRET_API_KEY` is set; otherwise a stub (configured=false). */
export const getSubscriptionReconciler = (env: MirraEnv): SubscriptionReconciler => {
  const key = env.REVENUECAT_SECRET_API_KEY?.trim();
  if (key) return createRevenueCatReconciler(key, entitlementIdOf(env));
  return stubSubscriptionReconciler;
};
