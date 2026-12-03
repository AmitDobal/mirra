import { router } from "expo-router";

import { openProUpsell } from "@/features/you/AiLimitSheet";
import { isProNow } from "@/stores/pro-access";

/**
 * Coach chat entry (spec r6-discoverability §4 rule 3): every reply is an AI call, so a free
 * account gets the Pro sheet from the client check and no request is sent. The server still
 * decides: a 403 `pro_required` inside the chat keeps going through `handleAiGateError`.
 */
export const openAskVolt = (): void => {
  if (!isProNow()) {
    openProUpsell();
    return;
  }
  router.push("/(tabs)/plan-chat");
};
