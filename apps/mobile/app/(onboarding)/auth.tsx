import { router, useIsFocused } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { brandChrome, brandCopy } from "@/content/onboarding-v3/brand";
import { youCopy } from "@/content/onboarding-v3/you";
import { useOnboardingStore } from "@/features/onboarding";
import { AuthLegalLine } from "@/features/onboarding/components/AuthLegalLine";
import { AuthLoadingOverlay } from "@/features/onboarding/components/AuthLoadingOverlay";
import { AuthPlanCard } from "@/features/onboarding/components/AuthPlanCard";
import { AuthProviderButton } from "@/features/onboarding/components/AuthProviderButton";
import { BackHeader } from "@/features/onboarding/components/BackHeader";
import { finishAfterAuth } from "@/features/onboarding/services/post-auth-flow";
import {
  getBearerToken,
  hasSession,
  peekPostAuthIntent,
  setDevSession,
  setGoogleSession,
} from "@/lib/auth";
import { AppleSignInButton } from "@/lib/auth/AppleSignInButton";
import { GoogleSignInButton } from "@/lib/auth/GoogleSignInButton";
import { devTesterAllowed } from "@/lib/auth/dev-tester";
import { isGoogleAuthHandoff } from "@/lib/auth/funnel-nav";
import { logger } from "@/lib/logger";
import { getPurchases } from "@/lib/purchases";
import { layout } from "@/theme/r5";
import { Enter, Screen, Txt, Volt } from "@/ui/kit";

const devAuthAllowed = devTesterAllowed();
const VOLT = 120;

/**
 * Auth (r5 spec §8): one question, "Save your plan?", under Volt, the plan being saved, then
 * Apple (iOS, when configured) and Google. Routing after sign-in comes from /v1/me.
 */
const AuthScreen = () => {
  const c = onboardingCopy.auth;
  const chrome = brandChrome.auth;
  const [appleLabel, googleLabel] = brandCopy.auth.buttons;
  const focused = useIsFocused();
  const goal = useOnboardingStore((s) => s.goal);
  const trainingDays = useOnboardingStore((s) => s.trainingDays);
  /** Google flow in flight: authorize URL → browser return → session → post-auth start. */
  const [googlePending, setGooglePending] = useState(false);
  /** Apple API leg in flight (native sheet closed → session → post-auth start). */
  const [applePending, setApplePending] = useState(false);
  const busy = googlePending || applePending;
  const autoRan = useRef(false);
  /** Capture at mount so Google callback setting session does not race auto-finish. */
  const hadSessionOnMount = useRef(hasSession());
  const postAuthIntent = peekPostAuthIntent();
  const paywallIntent = postAuthIntent === "paywall" || postAuthIntent === "restore";

  const days = trainingDays.filter(Boolean).length;
  const goalLabel = goal ? youCopy.goal.options[goal] : chrome.planFallback;
  const planTitle = days > 0 ? `${goalLabel} · ${chrome.planDays(days)}` : goalLabel;

  const handleBack = () => {
    if (busy) return;
    if (router.canGoBack()) router.back();
  };

  /**
   * Session already existed on mount (skip signup / deep link): route from /v1/me.
   * Skip when Google OAuth handoff is in flight — `onSignedIn` owns that path.
   */
  useEffect(() => {
    if (autoRan.current) return;
    if (!hadSessionOnMount.current) return;
    if (isGoogleAuthHandoff()) return;
    autoRan.current = true;
    void finishAfterAuth("existing");
  }, []);

  const handleDevTester = () => {
    if (busy) return;
    void (async () => {
      await setDevSession();
      await finishAfterAuth("dev");
    })();
  };

  /** Google and Apple share one session path: Better Auth user id + bearer → /v1/me routing. */
  const handleSignedIn = async (provider: "google" | "apple", userId: string, bearer?: string | null) => {
    await setGoogleSession(userId, bearer ?? getBearerToken());
    try {
      await getPurchases().logIn(userId);
    } catch {
      /* stub/RC login optional; session still valid */
    }
    logger.info(`auth.${provider}.session_ok`);
    await finishAfterAuth("google");
  };

  const handleAppleError = (message: string) => {
    Alert.alert(c.appleFailedTitle, message || c.appleFailedBody);
  };

  const handleGoogleError = (message: string) => {
    Alert.alert(c.googleFailedTitle, message || c.googleFailedBody);
  };

  const footer = (
    <>
      <AppleSignInButton
        label={appleLabel}
        pending={applePending}
        disabled={googlePending}
        onPendingChange={setApplePending}
        onSignedIn={(userId, bearer) => handleSignedIn("apple", userId, bearer)}
        onError={handleAppleError}
        renderButton={(p) => <AuthProviderButton provider="apple" {...p} />}
      />
      <GoogleSignInButton
        label={googleLabel}
        pending={googlePending}
        onPendingChange={setGooglePending}
        onSignedIn={(userId, bearer) => handleSignedIn("google", userId, bearer)}
        onError={handleGoogleError}
        renderButton={(p) => <AuthProviderButton provider="google" {...p} disabled={p.disabled || applePending} />}
      />
      <AuthLegalLine />
    </>
  );

  return (
    <Screen header={<BackHeader label={chrome.back} onBack={handleBack} />} footer={footer}>
      <View style={styles.body}>
        <Enter index={0}>
          <Volt pose="idle" size={VOLT} paused={!focused || busy} />
        </Enter>
        <Enter index={1}>
          <Txt role="title" header center>
            {brandCopy.auth.bubble}
          </Txt>
        </Enter>
        <Enter index={2} style={styles.card}>
          <AuthPlanCard title={planTitle} />
        </Enter>
        {devAuthAllowed ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={c.devTester}
            onPress={handleDevTester}
            disabled={busy}
            style={styles.dev}
          >
            <Txt role="bodySm" ink="accent" center>
              {paywallIntent ? c.devTesterPaywall : c.devTester}
            </Txt>
          </Pressable>
        ) : null}
      </View>
      <AuthLoadingOverlay visible={busy} body={applePending ? c.loadingBodyApple : undefined} />
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: "center", justifyContent: "center", gap: layout.gutter },
  card: { alignSelf: "stretch", marginTop: layout.gutter },
  // Day-test builds only: 44 pt target, wraps instead of truncating.
  dev: { minHeight: layout.tapMin, justifyContent: "center" },
});

export default AuthScreen;
