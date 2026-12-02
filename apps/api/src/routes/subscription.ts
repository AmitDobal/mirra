import type { MeResponse, SubscriptionSyncResponse } from "@mirra/contracts";
import { Hono } from "hono";

import type { MirraEnv } from "../env";
import { effectiveStatus } from "../lib/billing/entitlement-state";
import { ApiError } from "../lib/errors";
import { hitRateLimit } from "../lib/rate-limit";
import { getSubscriptionReconciler } from "../lib/subscription-reconciler";
import type { AuthVars } from "../middleware/auth";
import { requireAuth } from "../middleware/auth";
import { readEntitlementRow, resyncSubscription } from "../services/entitlement-sync";

export const subscriptionRoutes = new Hono<{ Bindings: MirraEnv; Variables: AuthVars }>();

const SYNC_MAX = 10;
const SYNC_WINDOW_MS = 10 * 60_000;

/**
 * AMI-218: after purchase / restore the app nudges the API to ask RevenueCat directly
 * (covers webhook delay). Body is ignored: the caller can only re-sync their OWN id, and the
 * state comes from RevenueCat REST, never from the client.
 */
subscriptionRoutes.post("/v1/me/subscription/sync", requireAuth, async (c) => {
  const userId = c.get("userId");
  if (!(await hitRateLimit(c.env.DB, `rc_sync:${userId}`, SYNC_MAX, SYNC_WINDOW_MS))) {
    throw new ApiError("rate_limited", "Too many subscription syncs", 429);
  }
  const reconciler = getSubscriptionReconciler(c.env);
  let reconciled = false;
  if (reconciler.configured) {
    try {
      await resyncSubscription(c.env.DB, reconciler, userId);
      reconciled = true;
    } catch (err) {
      console.warn("[revenuecat] sync failed", { userId, message: String(err) });
    }
  }
  const row = await readEntitlementRow(c.env.DB, userId);
  const body: SubscriptionSyncResponse = {
    entitlement: {
      status: effectiveStatus(row?.status, row?.expires_at ?? null, Date.now()) as MeResponse["entitlement"]["status"],
      expiresAt: row?.expires_at ?? null,
      productId: row?.product_id ?? null,
    },
    reconciled,
  };
  return c.json(body);
});
