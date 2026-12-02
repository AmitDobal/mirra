import { importPKCS8, SignJWT } from "jose";

import type { AppleConfig } from "../lib/apple-config";
import type { AppleIdentityPort, AppleTokenGrant, AppleTokenHint } from "../ports/apple-identity";

const APPLE_AUD = "https://appleid.apple.com";
const TOKEN_URL = "https://appleid.apple.com/auth/token";
const REVOKE_URL = "https://appleid.apple.com/auth/revoke";

type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

/**
 * Apple `client_secret`: ES256 JWT signed with the `.p8` key. `sub` = the client id
 * the tokens were issued to. Native sheet tokens belong to the bundle id.
 */
export const createAppleClientSecret = async (cfg: AppleConfig, nowSec = Math.floor(Date.now() / 1000)) => {
  const key = await importPKCS8(cfg.privateKey, "ES256");
  return new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid: cfg.keyId })
    .setIssuer(cfg.teamId)
    .setSubject(cfg.bundleId)
    .setAudience(APPLE_AUD)
    .setIssuedAt(nowSec)
    .setExpirationTime(nowSec + 300)
    .sign(key);
};

const str = (v: unknown): string | null => (typeof v === "string" && v.length > 0 ? v : null);

/** REST adapter for Apple's token + revoke endpoints. `fetchImpl` is injectable for tests. */
export const createAppleIdentityRest = (
  cfg: AppleConfig,
  fetchImpl: FetchLike = (input, init) => fetch(input, init),
): AppleIdentityPort => {
  const post = async (url: string, fields: Record<string, string>): Promise<Response> => {
    const clientSecret = await createAppleClientSecret(cfg);
    const body = new URLSearchParams({ client_id: cfg.bundleId, client_secret: clientSecret, ...fields });
    return fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
  };

  return {
    exchangeCode: async (code: string): Promise<AppleTokenGrant> => {
      const res = await post(TOKEN_URL, { code, grant_type: "authorization_code" });
      if (!res.ok) throw new Error(`apple_token_exchange_${res.status}`);
      const json = (await res.json()) as Record<string, unknown>;
      return { refreshToken: str(json.refresh_token), accessToken: str(json.access_token) };
    },
    revokeToken: async (token: string, hint: AppleTokenHint): Promise<void> => {
      const res = await post(REVOKE_URL, { token, token_type_hint: hint });
      if (!res.ok) throw new Error(`apple_revoke_${res.status}`);
    },
  };
};
