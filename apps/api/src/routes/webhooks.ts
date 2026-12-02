import { Hono } from "hono";

import type { MirraEnv } from "../env";
import { bearerMatches } from "../lib/billing/bearer";
import { RevenueCatWebhookBodySchema } from "../lib/billing/revenuecat-schema";
import { unauthorized } from "../lib/errors";
import { entitlementIdOf, getSubscriptionReconciler } from "../lib/subscription-reconciler";
import { parseBody } from "../lib/validate";
import { processRevenueCatEvent } from "../services/revenuecat-webhook";

/**
 * AMI-218: RevenueCat → Mirra entitlement sync. The ONLY production path that grants Pro.
 * Auth = `Authorization: Bearer $REVENUECAT_WEBHOOK_SECRET` (set in the RevenueCat dashboard).
 * 200 for every handled outcome (incl. duplicate / unknown user) so RevenueCat stops retrying.
 */
export const webhookRoutes = new Hono<{ Bindings: MirraEnv }>();

webhookRoutes.post("/v1/webhooks/revenuecat", async (c) => {
  if (!(await bearerMatches(c.req.header("authorization"), c.env.REVENUECAT_WEBHOOK_SECRET))) {
    if (!c.env.REVENUECAT_WEBHOOK_SECRET?.trim()) console.error("[revenuecat] REVENUECAT_WEBHOOK_SECRET is not set");
    throw unauthorized("Invalid webhook authorization");
  }
  const body = parseBody(RevenueCatWebhookBodySchema, await c.req.json().catch(() => null));
  const outcome = await processRevenueCatEvent(
    {
      d1: c.env.DB,
      reconciler: getSubscriptionReconciler(c.env),
      entitlementId: entitlementIdOf(c.env),
      ignoreSandbox: c.env.REVENUECAT_IGNORE_SANDBOX === "true",
    },
    body.event,
  );
  console.log("[revenuecat] webhook", { id: body.event.id, type: body.event.type, env: body.event.environment, outcome });
  return c.json({ ok: true, outcome });
});
