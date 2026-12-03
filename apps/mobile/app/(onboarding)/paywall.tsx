import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Alert, Linking, StyleSheet, View, useWindowDimensions } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { useOnboardingStore } from "@/features/onboarding";
import { BackHeader } from "@/features/onboarding/components/BackHeader";
import { PaywallFooter } from "@/features/onboarding/components/PaywallChrome";
import { PaywallFeatureList } from "@/features/onboarding/components/PaywallFeatureList";
import { PaywallHero } from "@/features/onboarding/components/PaywallHero";
import { PAYWALL_BADGE_RISE, PaywallPlanCard } from "@/features/onboarding/components/PaywallPlanCard";
import { completeOnboardingFunnel } from "@/features/onboarding/services/complete-funnel";
import { createSingleFlight, purchaseFailureText } from "@/features/onboarding/services/paywall-flow";
import { personalizePlanAfterPurchase } from "@/features/onboarding/services/personalize-plan";
import { paywallLabels, resolvePaywallPlans } from "@/features/onboarding/services/paywall-prices";
import { grantDevEntitlement } from "@/lib/api/credits";
import {
  canDevTrial,
  hasSession,
  requireSignedInUser,
  setPostAuthIntent,
  takeRestoreResume,
} from "@/lib/auth";
import { shouldReplaceFunnelDest } from "@/lib/auth/funnel-nav";
import {
  classifyRestore,
  MIRRA_PRO_ENTITLEMENT,
  usePurchases,
} from "@/lib/purchases";
import { useEntitlementStore } from "@/stores/entitlement-store";
import { useMeStore } from "@/stores/me-store";
import { grid, layout } from "@/theme/r5";
import { Enter, Screen } from "@/ui/kit";

/** Below this height (iPhone SE) the hero and the gaps shrink so the whole offer fits one screen. */
const SHORT_SCREEN = 700;

/**
 * Hard paywall (r5 spec §8 on AMI-218 / AMI-220 logic): one promise, four benefits, two plans,
 * one CTA. Everything fits one screen on iPhone SE and up; the CTA and the legal line are in
 * the sticky footer, so they are on screen even with large text. X never grants Pro: it lets
 * the user in as a free account (r6), where AI stays behind the Pro sheet.
 */
const PaywallScreen = () => {
  const c = onboardingCopy.paywall;
  const short = useWindowDimensions().height < SHORT_SCREEN;
  const selected = useOnboardingStore((s) => s.paywallPlan);
  const setPaywallPlan = useOnboardingStore((s) => s.setPaywallPlan);
  const { purchase, restore, loadOfferings, offerings, trialEligibility } = usePurchases();
  const resumedRestore = useRef(false);
  const [busy, setBusy] = useState(false);
  const [purchaseError, setPurchaseError] = useState<string | null>(null);
  const [single] = useState(() => createSingleFlight(setBusy));

  useEffect(() => {
    void loadOfferings();
  }, [loadOfferings]);

  const finishPro = () => {
    // AMI-224: the purchase is the one trigger for the AI-personalised plan (non-blocking).
    void personalizePlanAfterPurchase();
    void completeOnboardingFunnel().then(() => {
      if (!shouldReplaceFunnelDest("/(tabs)/today")) return;
      router.replace("/(tabs)/today");
    });
  };

  const goAuth = (intent: "paywall" | "tabs" | "restore") => {
    setPostAuthIntent(intent);
    router.push("/(onboarding)/auth");
  };

  // AMI-218: App Store prices from the RevenueCat current offering; copy prices only as the
  // fallback. AMI-214: trial, discount and CTA wording derived from the same offering.
  // AMI-220: trial wording + legal line only when this Apple ID is confirmed eligible.
  const plans = resolvePaywallPlans(offerings, c);
  const labels = paywallLabels(plans, selected, c, trialEligibility);
  const packageId = plans[labels.plan].packageId;

  const ensureGoogleForPurchase = (intent: "paywall" | "restore" = "paywall"): boolean => {
    if (requireSignedInUser()) return true;
    goAuth(intent);
    return false;
  };

  const handleTrial = () =>
    single(async () => {
      setPurchaseError(null);
      // Dev/day-test Dev Tester: no store, no Google. Grant the API dev entitlement (AMI-183).
      if (canDevTrial()) {
        try {
          await grantDevEntitlement();
          useEntitlementStore.getState().setStatus("active");
          void useMeStore.getState().ensureMe({ force: true }).catch(() => undefined);
          finishPro();
        } catch {
          Alert.alert(c.devTrialFailedTitle, c.devTrialFailedBody);
        }
        return;
      }
      if (!ensureGoogleForPurchase()) return;
      // usePurchases blocks until RevenueCat logIn matches the session, then waits for the
      // server confirm (/v1/me/subscription/sync) before resolving.
      const result = await purchase(packageId);
      if (result.ok) {
        finishPro();
        return;
      }
      setPurchaseError(purchaseFailureText(result, c.purchaseErrorFallback));
    });

  /** Restore must find an active `pro` entitlement — empty/stub ok never unlocks. */
  const runRestore = async () => {
    const outcome = classifyRestore(await restore(), MIRRA_PRO_ENTITLEMENT);
    if (outcome.kind === "pro") {
      finishPro();
      return;
    }
    if (outcome.kind === "error") {
      Alert.alert(c.restoreErrorTitle, outcome.message || c.restoreErrorFallback);
      return;
    }
    Alert.alert(c.restoreNoneTitle, c.restoreNoneBody);
  };

  const handleRestore = () =>
    single(async () => {
      setPurchaseError(null);
      if (!ensureGoogleForPurchase("restore")) return;
      await runRestore();
    });

  /** Google auth returned with intent=restore → restore once, no second tap. */
  useEffect(() => {
    if (resumedRestore.current) return;
    if (!takeRestoreResume()) return;
    resumedRestore.current = true;
    void single(runRestore);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Close (r6 owner decision): X never grants Pro, it lets the user in as a free account.
   * No session → auth first. Opened from inside the app (Pro sheet `See plans`) → back to
   * where the user was. After onboarding → mark the funnel done and land on Today; every AI
   * entry there shows a `Pro` tag and opens the Pro sheet, with no request sent.
   */
  const handleClose = () => {
    if (!hasSession()) {
      goAuth("paywall");
      return;
    }
    if (useOnboardingStore.getState().completed && router.canGoBack()) {
      router.back();
      return;
    }
    void single(async () => {
      await completeOnboardingFunnel();
      if (shouldReplaceFunnelDest("/(tabs)/today")) router.replace("/(tabs)/today");
    });
  };

  return (
    <Screen
      header={<BackHeader close label={c.closeLabel} onBack={handleClose} />}
      footer={
        <PaywallFooter
          cta={labels.cta}
          legal={labels.legal}
          busy={busy}
          error={purchaseError}
          onCta={() => void handleTrial()}
          onRestore={() => void handleRestore()}
          onTerms={() => void Linking.openURL(onboardingCopy.auth.termsUrl)}
          onPrivacy={() => void Linking.openURL(onboardingCopy.auth.privacyUrl)}
        />
      }
    >
      <View style={short ? styles.tight : styles.roomy}>
        <Enter index={0}>
          <PaywallHero short={short} />
        </Enter>
        <Enter index={1}>
          <PaywallFeatureList short={short} />
        </Enter>
        <Enter index={2}>
          <View accessibilityRole="radiogroup" accessibilityLabel={c.plansLabel} style={styles.plans}>
            {plans.annual.available ? (
              <PaywallPlanCard
                title={c.annual}
                price={plans.annual.price}
                unit={c.annualUnit}
                unitSpoken={c.annualUnitSpoken}
                perMonth={labels.annualPerMonth}
                note={labels.annualNote}
                badge={labels.badge}
                selected={labels.plan === "annual"}
                onSelect={() => setPaywallPlan("annual")}
              />
            ) : null}
            {plans.monthly.available ? (
              <PaywallPlanCard
                title={c.monthly}
                price={plans.monthly.price}
                unit={c.monthlyUnit}
                unitSpoken={c.monthlyUnitSpoken}
                note={labels.monthlyNote}
                selected={labels.plan === "monthly"}
                onSelect={() => setPaywallPlan("monthly")}
              />
            ) : null}
          </View>
        </Enter>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  tight: { gap: grid.x2 },
  roomy: { gap: layout.section },
  // Room above the first card for its "Best value" tag, so the tag never touches the tiles.
  plans: { gap: layout.gutter, paddingTop: PAYWALL_BADGE_RISE },
});

export default PaywallScreen;
