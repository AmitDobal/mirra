import * as SecureStore from "expo-secure-store";

import { getLocalUserId, LOCAL_USER_ID, wipeUserRows } from "@/db";
import { useAlertsStore } from "@/features/alerts/alerts-store";
import { clearVoiceCuePrefs } from "@/features/coach/voice-cue-prefs";
import { clearRecentSearches } from "@/features/exercise/use-recent-searches";
import { useCoachStore, usePlanChatStore } from "@/features/coach";
import { useChefStore } from "@/features/fuel/chef-store";
import { useFuelStore } from "@/features/fuel";
import { goalStore } from "@/features/goal/goal-store";
import { useMealPlanStore } from "@/features/fuel/meal-plan-store";
import { useHistoryStore } from "@/features/history";
import { useOnboardingStore } from "@/features/onboarding";
import { clearQuizWalked } from "@/features/onboarding/services/submit-guard";
import { useProgressStore, useWeightStore } from "@/features/progress";
import { useBadgeStore } from "@/features/rank/badge-store";
import { useStrengthStore } from "@/features/strength";
import { useStreakStore } from "@/features/today/streak-store";
import { useAttendanceStore } from "@/features/today/attendance-store";
import { useTodayStore } from "@/features/today";
import { usePersonaStore } from "@/features/trainer";
import { useWorkoutStore } from "@/features/workout";
import { authClient } from "@/lib/auth/auth-client";
import { clearSession, getAuthUserId } from "@/lib/auth";
import { errorMessage, logger } from "@/lib/logger";
import { useCreditsStore } from "@/stores/credits-store";
import { useEntitlementStore } from "@/stores/entitlement-store";
import { useMeStore } from "@/stores/me-store";
import { usePlanStore } from "@/stores/plan-store";

import { clearDeviceKeys } from "./device-keys";

type Resettable = {
  readonly setState: (state: never, replace: true) => void;
  readonly getInitialState: () => unknown;
};

/** Zustand stores holding user data: restore each to its initial state. */
const DATA_STORES: readonly Resettable[] = [
  useOnboardingStore,
  usePlanStore,
  useEntitlementStore,
  useTodayStore,
  useFuelStore,
  useMealPlanStore,
  useChefStore,
  useHistoryStore,
  useProgressStore,
  useWeightStore,
  useCoachStore,
  usePlanChatStore,
  useWorkoutStore,
  usePersonaStore,
  useAttendanceStore,
  goalStore,
  // You tab tiles + alerts (AMI-213): another account must never see these after a switch.
  useBadgeStore,
  useStrengthStore,
  useStreakStore,
  useAlertsStore,
] as unknown as readonly Resettable[];

/** Restore every user-data store to its initial state (sign-out and delete). */
export const resetUserStores = (): void => {
  for (const store of DATA_STORES) {
    store.setState(store.getInitialState() as never, true);
  }
};

/** Drop per-user SecureStore flags (AMI-207 seen levels). Never throws. */
export const clearUserDeviceKeys = (): Promise<void> =>
  clearDeviceKeys(
    (key) => SecureStore.deleteItemAsync(key),
    (key, err) => logger.warn("account.device_key_clear_failed", { key, message: errorMessage(err) }),
  );

/**
 * Erase everything Mirra stored on this device for the current user:
 * SQLite rows, in-memory stores, cached /me + credits, device flags, SecureStore session.
 * SQLite is wiped BEFORE `clearSession` (which would re-home rows to the fallback id).
 */
export const wipeLocalUserData = async (): Promise<void> => {
  const ids = new Set([getAuthUserId(), getLocalUserId(), LOCAL_USER_ID]);
  for (const id of ids) {
    try {
      await wipeUserRows(id);
    } catch (err) {
      logger.error("account.wipe.sqlite_failed", { message: errorMessage(err) });
      throw err;
    }
  }
  try {
    await authClient.signOut();
  } catch {
    /* session already deleted server-side */
  }
  await Promise.all([
    useMeStore.getState().clear(),
    useCreditsStore.getState().clear(),
    clearVoiceCuePrefs(),
    clearRecentSearches(),
    clearUserDeviceKeys(),
  ]);
  resetUserStores();
  clearQuizWalked();
  await clearSession();
};
