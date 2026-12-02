/** Test-only Apple identity tokens signed with a local RS256 key (no network). */
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWTVerifyGetKey } from "jose";

export const BUNDLE_ID = "ai.mirra.app";
export const SERVICES_ID = "ai.mirra.app.web";

export type AppleFixture = {
  jwks: JWTVerifyGetKey;
  sign: (claims: Record<string, unknown>, opts?: TokenOpts) => Promise<string>;
};

type TokenOpts = { aud?: string; iss?: string; expSec?: number; iatSec?: number; foreign?: boolean };

export const sha256Hex = async (value: string): Promise<string> => {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
};

export const createAppleFixture = async (): Promise<AppleFixture> => {
  const real = await generateKeyPair("RS256", { extractable: true });
  const foreign = await generateKeyPair("RS256", { extractable: true });
  const jwk = { ...(await exportJWK(real.publicKey)), kid: "test-kid", alg: "RS256", use: "sig" };
  const jwks = createLocalJWKSet({ keys: [jwk] });
  const sign = async (claims: Record<string, unknown>, opts: TokenOpts = {}) => {
    const now = Math.floor(Date.now() / 1000);
    return new SignJWT(claims)
      .setProtectedHeader({ alg: "RS256", kid: "test-kid" })
      .setIssuer(opts.iss ?? "https://appleid.apple.com")
      .setAudience(opts.aud ?? BUNDLE_ID)
      .setIssuedAt(opts.iatSec ?? now)
      .setExpirationTime(opts.expSec ?? now + 600)
      .sign(opts.foreign ? foreign.privateKey : real.privateKey);
  };
  return { jwks, sign };
};

/** Apple claims for a user; `nonce` is the SHA-256 the native sheet received. */
export const appleClaims = async (sub: string, email: string, rawNonce: string, extra: Record<string, unknown> = {}) => ({
  sub,
  email,
  email_verified: "true",
  nonce: await sha256Hex(rawNonce),
  ...extra,
});
