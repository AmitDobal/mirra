import { Redirect, useLocalSearchParams } from "expo-router";
import { useLayoutEffect, useState } from "react";

import { TimelineScreen } from "@/features/onboarding/components/TimelineScreen";
import { useOnboardingStore } from "@/features/onboarding/store";
import type { GoalId } from "@/features/onboarding/types";

/** Answers per preview goal (Stitch S43c / S43b samples: 4 days, 45 min). */
const SAMPLES: Record<GoalId, { weightKg: number; goalWeightKg: number | null }> = {
  lose_fat: { weightKg: 72, goalWeightKg: 66 },
  build_muscle: { weightKg: 76, goalWeightKg: 80 },
  recomp: { weightKg: 76, goalWeightKg: 76 },
  performance: { weightKg: 80, goalWeightKg: null },
  consistent: { weightKg: 70, goalWeightKg: null },
};

const isGoal = (g: unknown): g is GoalId => typeof g === "string" && g in SAMPLES;

/**
 * Dev-only S43 variant preview (AMI-191): `mirra://dev/timeline?goal=recomp&reduced=1`.
 * Seeds the onboarding store once for the goal, then renders the real screen. Release
 * builds redirect home.
 */
const Seeded = ({ goal, reduced }: { readonly goal: GoalId; readonly reduced: boolean }) => {
  const [ready, setReady] = useState(false);
  // Seed after mount (not during render) so subscribed layout chrome never updates mid-render.
  useLayoutEffect(() => {
    const s = useOnboardingStore.getState();
    s.setGoal(goal);
    s.setWeightKg(SAMPLES[goal].weightKg);
    s.setGoalWeightKg(SAMPLES[goal].goalWeightKg);
    useOnboardingStore.setState({ trainingDays: [true, false, true, false, true, true, false] });
    s.setSessionMinutes(45);
    setReady(true);
  }, [goal]);
  if (!ready) return null;
  return <TimelineScreen reducedMotion={reduced ? true : undefined} />;
};

const DevTimeline = () => {
  const params = useLocalSearchParams<{ goal?: string; reduced?: string }>();
  const goal: GoalId = isGoal(params.goal) ? params.goal : "lose_fat";
  if (!__DEV__) return <Redirect href="/" />;
  // New deep-link params remount (re-seed) the preview.
  return <Seeded key={JSON.stringify(params)} goal={goal} reduced={params.reduced === "1"} />;
};

export default DevTimeline;
