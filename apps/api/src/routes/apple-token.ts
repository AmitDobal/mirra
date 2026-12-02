import { AppleTokenBodySchema, type AppleTokenResponse } from "@mirra/contracts";
import { Hono } from "hono";

import { createDb } from "../db";
import type { MirraEnv } from "../env";
import { getAppleIdentity } from "../lib/apple-identity";
import { parseBody } from "../lib/validate";
import type { AuthVars } from "../middleware/auth";
import { requireAuth } from "../middleware/auth";
import { saveAppleGrant } from "../services/apple-tokens";

export const appleTokenRoutes = new Hono<{
  Bindings: MirraEnv;
  Variables: AuthVars;
}>();

/**
 * AMI-217 — after native Apple sign-in, the app posts the one-time
 * `authorizationCode`. We exchange it for a refresh token and keep it on the
 * user's Apple `accounts` row so DELETE /v1/me can revoke it. Best effort:
 * sign-in already succeeded, so failures return `stored: false`, never 5xx.
 */
appleTokenRoutes.post("/v1/me/apple-token", requireAuth, async (c) => {
  const { authorizationCode } = parseBody(AppleTokenBodySchema, await c.req.json());
  const userId = c.get("userId");
  const apple = getAppleIdentity(c.env);
  let stored = false;
  if (apple) {
    try {
      const grant = await apple.exchangeCode(authorizationCode);
      stored = await saveAppleGrant(createDb(c.env.DB), userId, grant);
    } catch (err) {
      console.warn("[apple] code_exchange_failed", err instanceof Error ? err.message : String(err));
    }
  }
  const body: AppleTokenResponse = { ok: true, stored };
  return c.json(body);
});
