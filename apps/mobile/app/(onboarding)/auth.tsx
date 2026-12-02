import { router } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { brandChrome, brandCopy } from "@/content/onboarding-v3/brand";
import { youCopy } from "@/content/onboarding-v3/you";
import { OnboardingShell, useOnboardingStore } from "@/features/onboarding";
import { AuthLegalLine } from "@/features/onboarding/components/AuthLegalLine";
import { AuthLoadingOverlay } from "@/features/onboarding/components/AuthLoadingOverlay";
import { AuthPlanCard } from "@/features/onboarding/components/AuthPlanCard";
import { AuthProviderButton } from "@/features/onboarding/components/AuthProviderButton";
import { AuthVoltRow } from "@/features/onboarding/components/AuthVoltRow";
import { finishAfterAuth } from "@/features/onboarding/services/post-auth-flow";
import { useVoltScene } from "@/features/volt";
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
import { color, font, radius, space, type } from "@/theme/tokens";

const devAuthAllowed = devTesterAllowed();

/** S14c — Volt asks "Save your plan?"; Apple (iOS, when configured) + Google save-plan. Routing after sign-in comes from /v1/me. */
const AuthScreen = () => {
  // The screen draws its own quiz-spot Volt (S14c row); the shared host stays hidden.
  useVoltScene({ slot: "hidden" });
  const c = onboardingCopy.auth;
  const chrome = brandChrome.auth;
  const [appleLabel, googleLabel] = brandCopy.auth.buttons;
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

  return (
    <OnboardingShell
      header={
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={chrome.back}
            onPress={handleBack}
            disabled={busy}
            style={styles.back}
          >
            <ChevronLeft color={color.onSurface} size={20} strokeWidth={2.5} />
          </Pressable>
        </View>
      }
      footer={
        <View style={styles.footer}>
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
        </View>
      }
    >
      <AuthVoltRow text={brandCopy.auth.bubble} />
      <View style={styles.card}>
        <AuthPlanCard title={planTitle} />
      </View>
      {devAuthAllowed ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={c.devTester}
          onPress={handleDevTester}
          disabled={busy}
          hitSlop={8}
          style={styles.dev}
        >
          <Text style={styles.devText}>{paywallIntent ? c.devTesterPaywall : c.devTester}</Text>
        </Pressable>
      ) : null}
      <AuthLoadingOverlay visible={busy} body={applePending ? c.loadingBodyApple : undefined} />
    </OnboardingShell>
  );
};

const styles = StyleSheet.create({
  header: { height: 48, justifyContent: "center" },
  back: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHigh,
  },
  card: { marginTop: space.lg + 4 },
  dev: { marginTop: space.md, alignSelf: "center", paddingHorizontal: space.md, paddingVertical: space.xs },
  devText: {
    fontFamily: font.label,
    fontSize: type.labelMd.size,
    lineHeight: type.labelMd.line,
    color: color.primaryContainer,
  },
  footer: { gap: space.md - 4, paddingBottom: space.xs },
});

export default AuthScreen;
