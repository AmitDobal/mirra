import { aiGateAction } from "@/lib/api/ai-gate";
import { syncSubscription } from "@/lib/api/subscription";
import { errorMessage, logger } from "@/lib/logger";
import { useEntitlementStore } from "@/stores/entitlement-store";
import { useMeStore } from "@/stores/me-store";

import { openProActivating, openProUpsell } from "./AiLimitSheet";

/**
 * AMI-224: route an AI error to the right sheet. Returns true when it was the paywall answer
 * (caller then skips its own error copy). Webhook late → "activating" + one server sync so the
 * next tap works; it never grants AI locally.
 */
export const handleAiGateError = (err: unknown, where: string): boolean => {
  const action = aiGateAction(err, useEntitlementStore.getState().status);
  if (!action) return false;
  logger.info("ai_gate.blocked", { where, action });
  if (action === "paywall") {
    openProUpsell();
    return true;
  }
  openProActivating();
  void syncSubscription()
    .then(() => useMeStore.getState().ensureMe({ force: true }))
    .catch((e: unknown) => logger.warn("ai_gate.sync_failed", { message: errorMessage(e) }));
  return true;
};
