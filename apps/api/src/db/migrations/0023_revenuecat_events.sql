-- AMI-218: RevenueCat webhook entitlement sync. Additive only (old code ignores the new columns).
-- entitlements: ordering guard + what the admin console shows (last event, store env, auto-renew).
ALTER TABLE `entitlements` ADD COLUMN `last_event_id` text;
--> statement-breakpoint
ALTER TABLE `entitlements` ADD COLUMN `last_event_type` text;
--> statement-breakpoint
ALTER TABLE `entitlements` ADD COLUMN `last_event_at` integer;
--> statement-breakpoint
ALTER TABLE `entitlements` ADD COLUMN `environment` text;
--> statement-breakpoint
ALTER TABLE `entitlements` ADD COLUMN `store` text;
--> statement-breakpoint
ALTER TABLE `entitlements` ADD COLUMN `will_renew` integer;
--> statement-breakpoint
-- payment_events: id = RevenueCat event.id (PK = idempotency). outcome: applied | stale | unknown_user | ignored | sandbox_ignored.
ALTER TABLE `payment_events` ADD COLUMN `event_at` integer;
--> statement-breakpoint
ALTER TABLE `payment_events` ADD COLUMN `environment` text;
--> statement-breakpoint
ALTER TABLE `payment_events` ADD COLUMN `app_user_id` text;
--> statement-breakpoint
ALTER TABLE `payment_events` ADD COLUMN `outcome` text;
--> statement-breakpoint
CREATE INDEX `payment_events_user_created_idx` ON `payment_events` (`user_id`, `created_at`);
