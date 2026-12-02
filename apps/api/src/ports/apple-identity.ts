/** Apple token endpoints port (AMI-217): code exchange at sign-in, revoke at account deletion. */

export type AppleTokenGrant = {
  refreshToken: string | null;
  accessToken: string | null;
};

export type AppleTokenHint = "refresh_token" | "access_token";

export type AppleIdentityPort = {
  /** Exchange the one-time native `authorizationCode` (valid ~5 min) for tokens. */
  exchangeCode: (code: string) => Promise<AppleTokenGrant>;
  /** Revoke a user's Apple token (Apple requirement on account deletion). */
  revokeToken: (token: string, hint: AppleTokenHint) => Promise<void>;
};
