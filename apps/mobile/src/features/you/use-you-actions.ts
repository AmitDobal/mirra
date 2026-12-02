import Constants from "expo-constants";
import { router } from "expo-router";
import { Alert, Linking, Platform } from "react-native";

import { useOnboardingStore } from "@/features/onboarding";
import { creditsPool, type CreditsSnapshot } from "@/lib/api/credits";
import { clearSession, requireSignedInUser, setPostAuthIntent } from "@/lib/auth";
import { authClient } from "@/lib/auth/auth-client";
import { ANDROID_PACKAGE, manageSubscriptionUrl } from "@/lib/purchases/pro-access";
import { useCreditsStore } from "@/stores/credits-store";
import { useMeStore } from "@/stores/me-store";
import { usePlanStore } from "@/stores/plan-store";
import { isProNow } from "@/stores/pro-access";

import { openAiLimitSheet } from "./AiLimitSheet";
import { formatCreditsRefreshed } from "./training-location";
import { clearUserDeviceKeys, resetUserStores } from "./wipe-local-data";

const PRIVACY_URL = "https://adtechservices.in/privacy";
const TERMS_URL = "https://adtechservices.in/terms";

const openUrl = async (url: string) => {
  if (await Linking.canOpenURL(url)) await Linking.openURL(url);
  else Alert.alert("Link", url);
};

/** You-tab account actions (S24 behaviour): subscription, legal links, credits, sign out. */
export const useYouActions = (opts: {
  credits: CreditsSnapshot | null;
  creditsFetchedAt: number;
  onRefresh: () => void;
}) => {
  const clearMe = useMeStore((s) => s.clear);
  const clearCredits = useCreditsStore((s) => s.clear);
  const resetOnboarding = useOnboardingStore((s) => s.reset);
  const clearPlan = usePlanStore((s) => s.clear);

  const manageSub = () => {
    // Pro: the store owns the subscription (cancel / change plan). The paywall would just bounce.
    if (isProNow()) {
      const pkg = Constants.expoConfig?.android?.package ?? ANDROID_PACKAGE;
      const url = manageSubscriptionUrl(Platform.OS, pkg);
      Linking.openURL(url).catch(() => Alert.alert("Manage subscription", url));
      return;
    }
    if (!requireSignedInUser()) {
      setPostAuthIntent("paywall");
      router.push("/(onboarding)/auth");
      return;
    }
    router.push("/(onboarding)/paywall");
  };

  const creditsPress = () => {
    const { credits } = opts;
    if (credits && credits.remaining <= 0) {
      openAiLimitSheet(credits.resetsAt);
      return;
    }
    const pool = credits ? creditsPool(credits) : 0;
    Alert.alert(
      "AI credits",
      credits
        ? `${credits.remaining} of ${pool} left\nLast refreshed ${formatCreditsRefreshed(opts.creditsFetchedAt)}`
        : "Balance not loaded yet.",
      [
        { text: "Close", style: "cancel" },
        { text: "Refresh", onPress: opts.onRefresh },
      ],
    );
  };

  const signOut = () => {
    void (async () => {
      try {
        await authClient.signOut();
      } catch {
        /* still clear local */
      }
      await clearMe();
      await clearCredits();
      await clearUserDeviceKeys();
      await clearSession();
      resetOnboarding();
      clearPlan();
      // Account switch (AMI-213): the next user must not see this user's rank, strength or alerts.
      resetUserStores();
      router.replace("/(onboarding)/welcome");
    })();
  };

  return {
    manageSub,
    creditsPress,
    signOut,
    openPrivacy: () => void openUrl(PRIVACY_URL),
    openTerms: () => void openUrl(TERMS_URL),
  };
};
