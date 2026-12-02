import { createRemoteJWKSet, jwtVerify, type JWTPayload, type JWTVerifyGetKey } from "jose";

export const APPLE_ISSUER = "https://appleid.apple.com";
const APPLE_JWKS_URL = new URL("https://appleid.apple.com/auth/keys");

/** Isolate-wide JWKS cache (jose refetches on unknown `kid`, cools down between fetches). */
let remoteJwks: JWTVerifyGetKey | null = null;
export const appleJwks = (): JWTVerifyGetKey => {
  remoteJwks ??= createRemoteJWKSet(APPLE_JWKS_URL);
  return remoteJwks;
};

export type AppleIdTokenFailure =
  | "missing_nonce"
  | "nonce_mismatch"
  | "expired"
  | "wrong_audience"
  | "wrong_issuer"
  | "invalid";

export type AppleIdTokenResult =
  | { ok: true; claims: JWTPayload }
  | { ok: false; reason: AppleIdTokenFailure };

export type AppleVerifyOptions = {
  audiences: string[];
  jwks?: JWTVerifyGetKey;
};

const sha256Hex = async (value: string): Promise<string> => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
};

/** Mobile sends the raw nonce; the Apple sheet got its SHA-256, so the claim may be either. */
const nonceMatches = async (claim: unknown, raw: string): Promise<boolean> =>
  typeof claim === "string" && (claim === raw || claim === (await sha256Hex(raw)));

const failureFrom = (err: unknown): AppleIdTokenFailure => {
  const code = (err as { code?: string } | null)?.code;
  const claim = (err as { claim?: string } | null)?.claim;
  if (code === "ERR_JWT_EXPIRED") return "expired";
  if (code === "ERR_JWT_CLAIM_VALIDATION_FAILED" && claim === "aud") return "wrong_audience";
  if (code === "ERR_JWT_CLAIM_VALIDATION_FAILED" && claim === "iss") return "wrong_issuer";
  return "invalid";
};

/**
 * Verify an Apple identity token (AMI-217): RS256 signature against Apple JWKS,
 * `iss`, `aud` ∈ {bundle id, Services ID}, `exp` (+30 s skew), max age 1 h, and
 * a REQUIRED nonce. Better Auth treats nonce as optional; we fail closed.
 */
export const verifyAppleIdToken = async (
  token: string,
  nonce: string | undefined,
  opts: AppleVerifyOptions,
): Promise<AppleIdTokenResult> => {
  if (!nonce) return { ok: false, reason: "missing_nonce" };
  if (opts.audiences.length === 0) return { ok: false, reason: "wrong_audience" };
  try {
    const { payload } = await jwtVerify(token, opts.jwks ?? appleJwks(), {
      issuer: APPLE_ISSUER,
      audience: opts.audiences,
      algorithms: ["RS256"],
      maxTokenAge: "1h",
      clockTolerance: 30,
      requiredClaims: ["iss", "sub", "aud", "exp", "iat"],
    });
    if (!(await nonceMatches(payload.nonce, nonce))) return { ok: false, reason: "nonce_mismatch" };
    return { ok: true, claims: payload };
  } catch (err) {
    return { ok: false, reason: failureFrom(err) };
  }
};
