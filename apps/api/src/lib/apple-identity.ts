import { createAppleIdentityRest } from "../adapters/apple-identity-rest";
import type { MirraEnv } from "../env";
import type { AppleIdentityPort } from "../ports/apple-identity";
import { getAppleConfig } from "./apple-config";

/**
 * Factory — Apple REST adapter when all Apple secrets are set; otherwise `null`
 * (callers skip exchange / revoke and log). Routes and services use this only.
 */
export const getAppleIdentity = (env: MirraEnv): AppleIdentityPort | null => {
  const cfg = getAppleConfig(env);
  return cfg ? createAppleIdentityRest(cfg) : null;
};
