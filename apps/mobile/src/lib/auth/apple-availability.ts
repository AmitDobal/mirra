/**
 * Pure gate for the Sign in with Apple button (no RN imports → node:test).
 * Every input must be true; any false hides Apple and leaves Google as is.
 */
export type AppleGateInput = {
  /** `Platform.OS`. Apple native sign-in is iOS only. */
  readonly os: string;
  /**
   * Expo Go: identity tokens carry `aud = host.exp.Exponent`, which the API
   * rejects, so the button would always fail there.
   */
  readonly isExpoGo: boolean;
  /** Native module linked in this binary AND `isAvailableAsync()` true. */
  readonly nativeAvailable: boolean;
  /** API `GET /api/auth/providers` → `apple` (all Apple secrets set). */
  readonly serverEnabled: boolean;
};

export const shouldOfferApple = (g: AppleGateInput): boolean =>
  g.os === "ios" && !g.isExpoGo && g.nativeAvailable && g.serverEnabled;

/** `expo-apple-authentication` cancel code — user closed the sheet; stay quiet (HIG). */
export const APPLE_CANCEL_CODE = "ERR_REQUEST_CANCELED";

export const isAppleCancel = (err: unknown): boolean =>
  typeof err === "object" && err !== null && (err as { code?: unknown }).code === APPLE_CANCEL_CODE;

/** "Jane" + "Doe" → name object Better Auth expects; undefined when Apple sent nothing (second sign-in). */
export const appleNameFrom = (
  fullName: { givenName?: string | null; familyName?: string | null } | null | undefined,
): { firstName?: string; lastName?: string } | undefined => {
  const firstName = fullName?.givenName?.trim() || undefined;
  const lastName = fullName?.familyName?.trim() || undefined;
  return firstName || lastName ? { firstName, lastName } : undefined;
};
