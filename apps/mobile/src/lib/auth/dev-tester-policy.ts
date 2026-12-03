/**
 * Pure allowlist for Dev Tester + paywall soft-skip. Kept free of Expo imports
 * so it can be unit-tested with `node --test`.
 *
 * Open only for local dev (`__DEV__`) or builds that set
 * `EXPO_PUBLIC_ALLOW_DEV_AUTH=true` (EAS Update day-test). App Store builds
 * leave the flag unset, so they stay hard-gated.
 */
export const isDevTesterEnabled = (isDev: boolean, allowDevAuth: boolean): boolean =>
  isDev || allowDevAuth;

export const canSoftSkipPaywallFor = (
  isDev: boolean,
  allowDevAuth: boolean,
  hasUser: boolean,
): boolean => isDevTesterEnabled(isDev, allowDevAuth) && hasUser;

/**
 * Test builds on the hard paywall (AMI-183): "Start trial" grants the API dev entitlement
 * instead of a store purchase. Owner 2026-12-03: any signed-in account (Dev Tester, Google,
 * Apple) on a day-test build gets free Pro, because Expo Go has no store. Never in store
 * builds: they leave `EXPO_PUBLIC_ALLOW_DEV_AUTH` unset, and the API route 404s without
 * `ALLOW_DEV_USER_HEADER`.
 */
export const canDevTrialFor = (isDev: boolean, allowDevAuth: boolean, authMode: string | null): boolean =>
  isDevTesterEnabled(isDev, allowDevAuth) && authMode !== null;
