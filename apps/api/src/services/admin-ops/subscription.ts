/**
 * AMI-219: admin "Re-sync from RevenueCat". Pulls the subscriber through the SubscriptionReconciler
 * port (never RevenueCat directly) and writes it with the same `resyncSubscription` service as
 * `POST /v1/me/subscription/sync` and TRANSFER webhooks. It never grants Pro by itself: the status
 * written is whatever RevenueCat reports (or `expired` when RevenueCat has no entitlement left).
 *  - Reconciler not configured (`REVENUECAT_SECRET_API_KEY` unset): refusal `not_configured`, no write.
 *  - RevenueCat down / non-2xx: refusal `upstream_error`, no write (fetch happens before any write).
 * Each applied sync leaves an `audit_log` row `admin.subscription_resync`.
 */
import { z } from "zod";

import { resyncSubscription } from "../entitlement-sync";
import { raw } from "../credits-ledger";
import { authorizeFor, invalid, opsError, reasonSchema, userIdSchema, writeAudit, type AdminOpsDeps, type OpsResult } from "./common";

export const ResyncSubscriptionSchema = z.object({ userId: userIdSchema, reason: reasonSchema, actor: z.string() });

export type ResyncSubscriptionResult = OpsResult<{ status: string; expiresAtMs: number | null; changed: boolean }>;

export const NOT_CONFIGURED_MESSAGE =
  "REVENUECAT_SECRET_API_KEY is not set on mirra-api, so re-sync is off. Webhooks still update the subscription.";

export const resyncSubscriptionOp = async (deps: AdminOpsDeps, input: unknown): Promise<ResyncSubscriptionResult> => {
  const parsed = ResyncSubscriptionSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { userId, reason, actor } = parsed.data;
  const auth = await authorizeFor(deps, { act: "resyncSubscription", userId, actor });
  if (!auth.ok) return auth;
  if (!deps.reconciler.configured) return opsError("not_configured", NOT_CONFIGURED_MESSAGE);

  const now = deps.now();
  let r: Awaited<ReturnType<typeof resyncSubscription>>;
  try {
    r = await resyncSubscription(raw(deps.db), deps.reconciler, userId, now);
  } catch (err) {
    // Outcome only (no user id): the reconciler fetches before it writes, so nothing changed.
    console.error(JSON.stringify({ msg: "admin_ops.resync_upstream", error: String(err instanceof Error ? err.message : err).slice(0, 200) }));
    return opsError("upstream_error", "RevenueCat did not answer. Nothing was changed. Try again in a minute.");
  }
  if (!r.configured) return opsError("not_configured", NOT_CONFIGURED_MESSAGE);
  await writeAudit(deps.db, {
    userId,
    action: "admin.subscription_resync",
    actor: auth.actor,
    meta: { reason, status: r.status, changed: r.changed },
    now,
  });
  return { ok: true, status: r.status, expiresAtMs: r.expiresAtMs, changed: r.changed };
};
