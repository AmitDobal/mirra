import { router } from "expo-router";

import { OnboardingShell } from "@/features/onboarding";
import { WelcomeFooter } from "@/features/onboarding/components/WelcomeFooter";
import { WelcomeHero } from "@/features/onboarding/components/WelcomeHero";
import { WelcomeSteps } from "@/features/onboarding/components/WelcomeSteps";
import { finishAfterAuth } from "@/features/onboarding/services/post-auth-flow";
import { hasSession, setPostAuthIntent } from "@/lib/auth";
import { haptics } from "@/lib/haptics";
import { useReducedMotion } from "@/ui/motion";

/** S02d — Welcome hook with the `welcome-hero` loop (Stitch S02d). */
const WelcomeScreen = () => {
  const reducedMotion = useReducedMotion();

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
    <OnboardingShell
      footer={
        <WelcomeFooter
          reducedMotion={reducedMotion}
          onContinue={handleContinue}
          onAccount={handleAccount}
        />
      }
    >
      <WelcomeHero reducedMotion={reducedMotion} />
      <WelcomeSteps reducedMotion={reducedMotion} />
    </OnboardingShell>
  );
};

export default WelcomeScreen;
