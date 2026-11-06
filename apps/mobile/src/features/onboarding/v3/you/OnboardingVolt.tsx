import { useSegments } from "expo-router";
import { useEffect } from "react";

import { VoltHost, volt } from "@/features/volt";

import { bindVoltPort } from "../volt-port";
import { useQuizSpot } from "./quiz-spot";

/** Routes that show no host Volt: brand clips own Volt there (AMI-197) and the paywall has none. */
const HOST_HIDDEN = new Set(["splash", "welcome", "generating", "paywall"]);

/**
 * The onboarding Volt (arch v3 §4.3): one `VoltHost` above the Stack, bound to the quiz
 * shell's `VoltPort` so `useAutoAdvance` cheers drive it. Screens place it via `VoltSlot` /
 * `useVoltScene`; brand routes hide it.
 */
export const OnboardingVolt = () => {
  const segments = useSegments();
  const leaf = segments.at(-1) ?? "";
  const top = useQuizSpot((s) => s.top);

  useEffect(() => {
    bindVoltPort({ react: (state, flavor) => volt.react(state, flavor ?? null), lookAt: (pt) => volt.lookAt(pt) });
    return () => {
      bindVoltPort(null);
      volt.setSlot("hidden");
    };
  }, []);

  useEffect(() => {
    if (HOST_HIDDEN.has(leaf)) volt.setSlot("hidden");
  }, [leaf]);

  return <VoltHost quizTop={top ?? undefined} />;
};
