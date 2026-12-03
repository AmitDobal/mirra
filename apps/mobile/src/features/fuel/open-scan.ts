import { router } from "expo-router";

import { openProUpsell } from "@/features/you/AiLimitSheet";
import { isProNow } from "@/stores/pro-access";

import { scanEntry, type ScanMode } from "./parts/fuel-model";

/**
 * The one way into a meal scan (AMI-224 hard paywall): the estimate is an AI call, so a free
 * user gets the Pro sheet before the camera opens, never a failed scan after it. Manual
 * logging stays free. The server still decides; this only saves the user a dead end.
 */
export const openMealScan = (mode: ScanMode): void => {
  const entry = scanEntry(mode, isProNow());
  if (entry === "pro-sheet") {
    openProUpsell();
    return;
  }
  router.push(entry);
};

export const openLogMeal = (): void => router.push("/(tabs)/log-meal");
