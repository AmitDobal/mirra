import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { OnboardingShell } from "@/features/onboarding";
import { WelcomeFooter } from "@/features/onboarding/components/WelcomeFooter";
import { WelcomeHero } from "@/features/onboarding/components/WelcomeHero";
import { finishAfterAuth } from "@/features/onboarding/services/post-auth-flow";
import { useVoltScene } from "@/features/volt";
import { hasSession, setPostAuthIntent } from "@/lib/auth";
import { haptics } from "@/lib/haptics";

/** Stitch s02e: the slot sits 56 pt below the status bar (the shell already adds 8). */
const SLOT_TOP = 48;

/** S02e — Volt says hi over the `volt-welcome` loop (Volt lives in the clip, host hidden). */
const WelcomeScreen = () => {
  useVoltScene({ slot: "hidden" });

  const handleContinue = () => {
    haptics.step();
    router.push("/(onboarding)/goal");
  };
  const handleAccount = () => {
    haptics.select();
    setPostAuthIntent("signin");
    if (hasSession()) {
      void finishAfterAuth("existing");
      return;
    }
    router.push("/(onboarding)/auth");
  };

  return (
    <OnboardingShell footer={<WelcomeFooter onContinue={handleContinue} onAccount={handleAccount} />}>
      <View style={styles.top}>
        <WelcomeHero />
      </View>
    </OnboardingShell>
  );
};

const styles = StyleSheet.create({ top: { marginTop: SLOT_TOP } });

export default WelcomeScreen;
