/**
 * Pure funnel routing (no React Native imports → unit-testable with `node --test`).
 *
 * Rules (docs/03-engineering/auth-onboarding-paywall-gates.md, r6 owner decision 2026-12-03):
 * - Tabs need: session + onboarded. Free users get in; AI stays behind the Pro sheet.
 * - The paywall is shown once per device after onboarding. Buying or closing it (X) both set
 *   `localCompleted`, and from then on a cold start lands on Today, paid or not.
 * - `serverOnboarded` = GET /v1/me `onboardingCompleted` (null = unknown/offline).
 * - `localCompleted` = SQLite `onboardingCompletedAt` / store flag (paywall bought or closed).
 */
export type ColdStartDest =
  | "/(tabs)/today"
  | "/(onboarding)/splash"
  | "/(onboarding)/welcome"
  | "/(onboarding)/goal"
  | "/(onboarding)/week-reveal"
  | "/(onboarding)/paywall";

export type EntitlementLike =
  | "trial"
  | "active"
  | "expired"
  | "grace"
  | "none"
  | null
  | undefined;

/** Trial, paid and grace periods unlock the app. */
export const isEntitledStatus = (status: EntitlementLike): boolean =>
  status === "trial" || status === "active" || status === "grace";

type KnownEntitlement = Exclude<EntitlementLike, null | undefined>;

/**
 * Tab guard: Zustand may still be `none` while persisted /v1/me says entitled.
 * Prefer an entitled local value; otherwise fall back to me cache.
 */
export const resolveEffectiveEntitlementStatus = (
  localStatus: EntitlementLike,
  meStatus: EntitlementLike,
): KnownEntitlement => {
  const local: KnownEntitlement =
    localStatus === null || localStatus === undefined ? "none" : localStatus;
  if (isEntitledStatus(local)) return local;
  if (meStatus && isEntitledStatus(meStatus)) return meStatus;
  return local;
};

export type FunnelInput = {
  readonly hasSession: boolean;
  readonly serverOnboarded: boolean | null;
  readonly localCompleted: boolean;
  /** Quiz finished / plan ready locally (resume reveal, never skip to Today). */
  readonly planGenerated: boolean;
  readonly entitled: boolean;
  /** User already passed week-reveal (Start CTA) → next gate is paywall. */
  readonly revealSeen?: boolean;
  /** Fresh Google sign-in (welcome "I already have an account" or reveal auth). */
  readonly afterSignIn?: boolean;
};

export const resolveColdStartRoute = (opts: FunnelInput): ColdStartDest => {
  if (!opts.hasSession) {
    return opts.planGenerated
      ? "/(onboarding)/week-reveal"
      : "/(onboarding)/splash";
  }

  const onboarded = opts.serverOnboarded === true || opts.localCompleted;
  if (onboarded && opts.entitled) return "/(tabs)/today";
  // Free user who already saw the paywall on this device (r6): straight to Today.
  if (opts.localCompleted) return "/(tabs)/today";

  if (onboarded) {
    // Server says onboarded, this device has not shown the paywall yet (new install, or
    // mid-funnel with a stale server flag): show it once. Its X lands on Today as free.
    if (opts.revealSeen || opts.afterSignIn) {
      return "/(onboarding)/paywall";
    }
    return opts.planGenerated
      ? "/(onboarding)/week-reveal"
      : "/(onboarding)/paywall";
  }

  if (opts.revealSeen) return "/(onboarding)/paywall";
  if (opts.planGenerated) return "/(onboarding)/week-reveal";
  return opts.afterSignIn ? "/(onboarding)/goal" : "/(onboarding)/welcome";
};

export type TabGuardInput = {
  readonly hasSession: boolean;
  /** Local funnel-complete flag: the paywall was bought or closed on this device. */
  readonly onboarded: boolean;
  /** Kept for callers and logs; it no longer blocks the tabs (r6: free users get in). */
  readonly entitled: boolean;
  /** `__DEV__` soft-skip of the paywall only. */
  readonly devPaywallSkip?: boolean;
  /**
   * Funnel resolver result (server /v1/me + SQLite) once hydrated; `undefined` = still
   * loading. Cold deep links skip `app/index.tsx`, so the in-memory `onboarded` flag is
   * false until this resolves (AMI-177).
   */
  readonly hydratedDest?: ColdStartDest;
};

export type TabGuardDest = Exclude<ColdStartDest, "/(tabs)/today">;

/**
 * `null` = allowed into tabs, `"pending"` = wait (render nothing, never redirect).
 * Only a hydrated funnel decision may send a user out of tabs, so an onboarded user is
 * never bounced to onboarding by unhydrated local state. Entitlement never blocks (r6).
 */
export const resolveTabGuard = (
  opts: TabGuardInput,
): TabGuardDest | "pending" | null => {
  if (!opts.hasSession) return "/(onboarding)/splash";
  if (opts.onboarded) return null;
  if (opts.hydratedDest === undefined) return "pending";
  if (opts.hydratedDest === "/(tabs)/today") return null;
  return opts.hydratedDest;
};
