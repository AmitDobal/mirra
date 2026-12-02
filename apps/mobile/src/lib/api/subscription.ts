import { SubscriptionSyncResponseSchema, type SubscriptionSyncResponse } from "@mirra/contracts";

import { apiFetch } from "./client";

/**
 * AMI-218 `POST /v1/me/subscription/sync`: the API asks RevenueCat (server-to-server) for this
 * user's subscription. Sends no status — the server never trusts the client for Pro.
 */
export const syncSubscription = async (): Promise<SubscriptionSyncResponse> =>
  SubscriptionSyncResponseSchema.parse(
    await apiFetch<unknown>("/v1/me/subscription/sync", { method: "POST", body: {} }),
  );
