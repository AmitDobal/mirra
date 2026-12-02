import type { BetterAuthOptions } from "better-auth";
import type { JWTVerifyGetKey } from "jose";

import type { MirraEnv } from "../env";
import { getAppleConfig } from "./apple-config";
import { verifyAppleIdToken } from "./apple-id-token";

type ProviderEnv = Pick<
  MirraEnv,
  | "GOOGLE_CLIENT_ID"
  | "GOOGLE_CLIENT_SECRET"
  | "APPLE_CLIENT_ID"
  | "APPLE_TEAM_ID"
  | "APPLE_KEY_ID"
  | "APPLE_PRIVATE_KEY"
  | "APPLE_APP_BUNDLE_ID"
>;

export type ProviderDeps = {
  /** Test seam — defaults to Apple's remote JWKS. */
  appleJwks?: JWTVerifyGetKey;
};

const googleCreds = (env: ProviderEnv) => {
  const clientId = env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
};

/** Which sign-in buttons the app may show. Booleans only — never ids or secrets. */
export const authProviderFlags = (env: ProviderEnv): { google: boolean; apple: boolean } => ({
  google: googleCreds(env) !== null,
  apple: getAppleConfig(env) !== null,
});

/**
 * Social providers. Google: unchanged browser OAuth. Apple (AMI-217): native
 * identity-token sign-in only (`signIn.social({ provider: "apple", idToken })`),
 * verified by our fail-closed verifier (nonce required, aud = bundle id | Services ID).
 */
export const buildSocialProviders = (
  env: ProviderEnv,
  deps: ProviderDeps = {},
): NonNullable<BetterAuthOptions["socialProviders"]> => {
  const google = googleCreds(env);
  const apple = getAppleConfig(env);
  return {
    ...(google ? { google: { ...google, prompt: "select_account" as const } } : {}),
    ...(apple
      ? {
          apple: {
            clientId: apple.servicesId,
            appBundleIdentifier: apple.bundleId,
            audience: apple.audiences,
            verifyIdToken: async (token: string, nonce?: string) =>
              (await verifyAppleIdToken(token, nonce, { audiences: apple.audiences, jwks: deps.appleJwks })).ok,
          },
        }
      : {}),
  };
};

/**
 * Same verified email via Google and Apple → one user (Better Auth links the
 * new account row). Apple private-relay emails never match a Google email, so
 * those stay separate users by design (Apple hides the real address).
 * Google keeps Better Auth defaults (links on Google's verified email); Apple is
 * trusted because Apple verifies every address it puts in the token.
 */
export const accountOptions: NonNullable<BetterAuthOptions["account"]> = {
  accountLinking: { enabled: true, trustedProviders: ["apple"] },
};
