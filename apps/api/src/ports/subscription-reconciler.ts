/**
 * Subscription truth from the billing provider (RevenueCat REST today). Used by the admin
 * "re-sync", the post-purchase `POST /v1/me/subscription/sync`, and TRANSFER webhooks.
 * Never call RevenueCat from routes directly: go through `getSubscriptionReconciler(env)`.
 */
export type SubscriberEntitlement = {
  readonly productId: string | null;
  /** null = lifetime / non-expiring. */
  readonly expiresAtMs: number | null;
  readonly gracePeriodExpiresAtMs: number | null;
  /** normal | trial | intro (lowercase, RevenueCat REST). */
  readonly periodType: string | null;
  readonly isSandbox: boolean | null;
  readonly store: string | null;
  readonly willRenew: boolean | null;
  readonly billingIssue: boolean;
};

export type SubscriberSnapshot = {
  readonly appUserId: string;
  /** null = the user has never held (or no longer holds any record of) the entitlement. */
  readonly entitlement: SubscriberEntitlement | null;
};

export type SubscriptionReconciler = {
  /** false = stub (no secret key): callers must not treat a null snapshot as "expired". */
  readonly configured: boolean;
  fetchSubscriber: (appUserId: string) => Promise<SubscriberSnapshot | null>;
};

export const stubSubscriptionReconciler: SubscriptionReconciler = {
  configured: false,
  fetchSubscriber: async () => null,
};
