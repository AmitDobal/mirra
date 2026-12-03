import { router } from "expo-router";

import { WelcomeFooter } from "@/features/onboarding/components/WelcomeFooter";
import { WelcomeHero } from "@/features/onboarding/components/WelcomeHero";
import { finishAfterAuth } from "@/features/onboarding/services/post-auth-flow";
import { useVoltScene } from "@/features/volt";
import { hasSession, setPostAuthIntent } from "@/lib/auth";
import { Screen } from "@/ui/kit";

/**
 * Welcome (r5): Volt the trainer says hi; one lime action in the sticky CTA zone.
 * The quiz's SVG Volt host stays hidden here (the new Volt is drawn by `WelcomeHero`).
 */
const WelcomeScreen = () => {
  useVoltScene({ slot: "hidden" });

  const handleContinue = () => router.push("/(onboarding)/goal");
  const handleAccount = () => {
    setPostAuthIntent("signin");
    if (hasSession()) {
      void finishAfterAuth("existing");
      return;
    }
    router.push("/(onboarding)/auth");
  };

  return (
    <Screen footer={<WelcomeFooter onContinue={handleContinue} onAccount={handleAccount} />}>
      <WelcomeHero />
    </Screen>
  );
};

export default WelcomeScreen;
