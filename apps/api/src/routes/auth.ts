import type { AuthProvidersResponse } from "@mirra/contracts";
import { Hono } from "hono";

import type { MirraEnv } from "../env";
import { createAuth } from "../lib/auth";
import { authProviderFlags } from "../lib/auth-providers";
import type { RequestIdVars } from "../middleware/request-id";

/**
 * Better Auth catch-all — `/api/auth/*` (Google OAuth, session, Expo cookie bridge).
 * Create auth per request so D1 stays request-scoped.
 */
export const authRoutes = new Hono<{
  Bindings: MirraEnv;
  Variables: RequestIdVars;
}>();

/** Lightweight mount probe (not a Better Auth built-in). No secret/config flags. */
authRoutes.get("/api/auth/ok", (c) => c.json({ ok: true }));

/** AMI-217: which sign-in buttons the app may show. Booleans only, no ids/secrets. */
authRoutes.get("/api/auth/providers", (c) => {
  const body: AuthProvidersResponse = authProviderFlags(c.env);
  return c.json(body);
});

authRoutes.on(
  ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  "/api/auth/*",
  (c) => {
    const auth = createAuth(c.env);
    return auth.handler(c.req.raw);
  },
);
