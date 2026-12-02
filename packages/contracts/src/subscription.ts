import { z } from "zod";

import { MeEntitlementSchema } from "./me";

/**
 * POST /v1/me/subscription/sync (AMI-218). The API asks RevenueCat (server-to-server) for the
 * caller's subscription and stores it. The client never sends a status; it only nudges.
 * `reconciled=false` = server has no RevenueCat REST key, entitlement is the stored row.
 */
export const SubscriptionSyncResponseSchema = z.object({
  entitlement: MeEntitlementSchema,
  reconciled: z.boolean(),
});

export type SubscriptionSyncResponse = z.infer<typeof SubscriptionSyncResponseSchema>;
