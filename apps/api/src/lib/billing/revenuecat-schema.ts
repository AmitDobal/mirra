import { z } from "zod";

/**
 * RevenueCat webhook payload (API v1.0). Only the fields Mirra reads are typed; the rest
 * pass through untouched so new RevenueCat fields never break parsing (forward-compatible).
 * https://www.revenuecat.com/docs/integrations/webhooks/event-types-and-fields
 */
const ms = z.number().int().nullish();
const ids = z.array(z.string().max(200)).max(100).nullish();

export const RevenueCatEventSchema = z
  .object({
    id: z.string().min(1).max(200),
    type: z.string().min(1).max(64),
    app_user_id: z.string().max(200).nullish(),
    original_app_user_id: z.string().max(200).nullish(),
    aliases: ids,
    transferred_from: ids,
    transferred_to: ids,
    entitlement_ids: ids,
    entitlement_id: z.string().max(200).nullish(),
    product_id: z.string().max(200).nullish(),
    new_product_id: z.string().max(200).nullish(),
    /** TRIAL | INTRO | NORMAL | PROMOTIONAL | PREPAID */
    period_type: z.string().max(32).nullish(),
    event_timestamp_ms: ms,
    purchased_at_ms: ms,
    expiration_at_ms: ms,
    grace_period_expiration_at_ms: ms,
    /** PRODUCTION | SANDBOX */
    environment: z.string().max(32).nullish(),
    store: z.string().max(32).nullish(),
    cancel_reason: z.string().max(64).nullish(),
    expiration_reason: z.string().max(64).nullish(),
  })
  .passthrough();

export const RevenueCatWebhookBodySchema = z
  .object({
    api_version: z.string().max(16).optional(),
    event: RevenueCatEventSchema,
  })
  .passthrough();

export type RevenueCatEvent = z.infer<typeof RevenueCatEventSchema>;

/** `GET /v1/subscribers/{id}` (RevenueCat REST v1), only what reconcile needs. */
const isoDate = z.string().nullish();

export const RevenueCatSubscriberSchema = z.object({
  subscriber: z
    .object({
      entitlements: z
        .record(
          z
            .object({
              expires_date: isoDate,
              grace_period_expires_date: isoDate,
              product_identifier: z.string().nullish(),
            })
            .passthrough(),
        )
        .default({}),
      subscriptions: z
        .record(
          z
            .object({
              expires_date: isoDate,
              period_type: z.string().nullish(),
              is_sandbox: z.boolean().nullish(),
              store: z.string().nullish(),
              unsubscribe_detected_at: isoDate,
              billing_issues_detected_at: isoDate,
              grace_period_expires_date: isoDate,
            })
            .passthrough(),
        )
        .default({}),
    })
    .passthrough(),
});

export type RevenueCatSubscriber = z.infer<typeof RevenueCatSubscriberSchema>;
