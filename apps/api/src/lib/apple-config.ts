import type { MirraEnv } from "../env";

/** Default iOS bundle id — the `aud` of identity tokens minted by the native sheet. */
export const DEFAULT_APPLE_BUNDLE_ID = "ai.mirra.app";

export type AppleConfig = {
  /** Services ID (web flow `aud`, Better Auth `clientId`). */
  servicesId: string;
  /** iOS bundle id (native flow `aud`; `client_id` for code exchange + revoke). */
  bundleId: string;
  teamId: string;
  keyId: string;
  /** PEM PKCS#8 body of the `.p8` key. */
  privateKey: string;
  /** Accepted `aud` values: bundle id first, then Services ID. */
  audiences: string[];
};

type AppleEnv = Pick<
  MirraEnv,
  "APPLE_CLIENT_ID" | "APPLE_TEAM_ID" | "APPLE_KEY_ID" | "APPLE_PRIVATE_KEY" | "APPLE_APP_BUNDLE_ID"
>;

/** Secrets pasted via `wrangler secret put` often keep literal `\n`; restore real newlines. */
const normalizePem = (raw: string): string => raw.replace(/\\n/g, "\n").trim();

/**
 * Apple is ON only when all four secrets are set. Any missing → `null`
 * (button hidden on mobile, Google untouched).
 */
export const getAppleConfig = (env: AppleEnv): AppleConfig | null => {
  const servicesId = env.APPLE_CLIENT_ID?.trim();
  const teamId = env.APPLE_TEAM_ID?.trim();
  const keyId = env.APPLE_KEY_ID?.trim();
  const privateKey = env.APPLE_PRIVATE_KEY ? normalizePem(env.APPLE_PRIVATE_KEY) : "";
  if (!servicesId || !teamId || !keyId || !privateKey) return null;
  const bundleId = env.APPLE_APP_BUNDLE_ID?.trim() || DEFAULT_APPLE_BUNDLE_ID;
  const audiences = [...new Set([bundleId, servicesId])];
  return { servicesId, bundleId, teamId, keyId, privateKey, audiences };
};
