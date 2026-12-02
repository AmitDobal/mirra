import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { users } from "./auth";

const nowMs = sql`(unixepoch() * 1000)`;

/**
 * One row per user. Written ONLY by the RevenueCat webhook / REST reconcile (AMI-218)
 * and the dev-only entitlement route. status: trial | active | grace | expired.
 */
export const entitlements = sqliteTable("entitlements", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  status: text("status").notNull(),
  productId: text("product_id"),
  rcAppUserId: text("rc_app_user_id"),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
  /** AMI-218: last applied RevenueCat event (or `RECONCILE`). Older events never overwrite. */
  lastEventId: text("last_event_id"),
  lastEventType: text("last_event_type"),
  lastEventAt: integer("last_event_at", { mode: "timestamp_ms" }),
  /** `PRODUCTION` | `SANDBOX`. */
  environment: text("environment"),
  /** `APP_STORE` | `PLAY_STORE` | … */
  store: text("store"),
  willRenew: integer("will_renew", { mode: "boolean" }),
});

/**
 * Keep after user delete for audit / tax. id = RevenueCat `event.id` (PK = webhook idempotency).
 * outcome: applied | stale | unknown_user | ignored | sandbox_ignored.
 */
export const paymentEvents = sqliteTable(
  "payment_events",
  {
    id: text("id").primaryKey(),
    userId: text("user_id"),
    type: text("type").notNull(),
    payloadJson: text("payload_json").notNull().default("{}"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
    eventAt: integer("event_at", { mode: "timestamp_ms" }),
    environment: text("environment"),
    appUserId: text("app_user_id"),
    outcome: text("outcome"),
  },
  (t) => [index("payment_events_user_created_idx").on(t.userId, t.createdAt)],
);
