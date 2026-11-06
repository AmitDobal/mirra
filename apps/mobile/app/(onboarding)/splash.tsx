import { router } from "expo-router";
import { useEffect } from "react";

import { SplashSting, useStingGate } from "@/features/onboarding/components/SplashSting";
import { stingSettled } from "@/features/onboarding/motion/boot-sting";
import { logger } from "@/lib/logger";

/**
 * S01c — Volt sting, then welcome. Reached when something sends a signed-out user here
 * after boot (tab guard, sign-out); a cold start plays the sting in the boot gate instead.
 */
const SplashScreen = () => {
  const { gate, onEnd, onStart, startedAt } = useStingGate();
  const settled = stingSettled(gate);

  useEffect(() => {
    if (!settled) return;
    logger.info("splash.route", { ms: Date.now() - startedAt, reduced: gate.reducedMotion });
    router.replace("/(onboarding)/welcome");
  }, [settled, startedAt, gate.reducedMotion]);

  return <SplashSting onEnd={onEnd} onStart={onStart} />;
};

export default SplashScreen;
