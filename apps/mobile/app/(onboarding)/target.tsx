import { useMemo } from "react";

import { QUIZ_NEXT, targetHoldCopy, youCopy } from "@/content/onboarding-v3";
import { weightText } from "@/features/goal/goal-format";
import { useOnboardingStore } from "@/features/onboarding";
import { TargetWeightCard } from "@/features/onboarding/components/TargetWeightCard";
import { TARGET_DIRECTION, targetRange } from "@/features/onboarding/flow/flow-defaults";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { buildTargetPaceView } from "@/features/onboarding/goal-preview";
import { LB_PER_KG } from "@/features/onboarding/quiz-v2-model";
import { goalToday, useGoalSource } from "@/features/onboarding/use-goal-preview";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";

/**
 * S06e — Goal weight by direction (down / up / hold). Pace is its own step now (S06f);
 * hold (recomp) asks "Stay near …?" and has no Skip.
 */
const TargetScreen = () => {
  const flow = useFlowStep("target");
  const goalWeightKg = useOnboardingStore((s) => s.goalWeightKg);
  const weightKg = useOnboardingStore((s) => s.weightKg);
  const heightCm = useOnboardingStore((s) => s.heightCm);
  const pace = useOnboardingStore((s) => s.pace);
  const weightUnit = useOnboardingStore((s) => s.weightUnit);
  const setGoalWeightKg = useOnboardingStore((s) => s.setGoalWeightKg);
  const setPace = useOnboardingStore((s) => s.setPace);

  const direction = TARGET_DIRECTION[flow.ctx.goal] ?? "hold";
  const hold = direction === "hold";
  const copy = hold ? targetHoldCopy(weightText(weightKg, weightUnit)) : direction === "up" ? youCopy.targetUp : youCopy.targetDown;
  const range = targetRange(direction, weightKg, heightCm);
  const kg = goalWeightKg ?? range.initial;
  const source = useGoalSource();
  const paceView = useMemo(() => buildTargetPaceView(source, kg, goalToday()), [source, kg]);
  const display = weightUnit === "kg" ? `${Math.round(kg)}` : `${Math.round(kg * LB_PER_KG)}`;

  const handleStep = (dir: 1 | -1) =>
    setGoalWeightKg(Math.min(range.max, Math.max(range.min, Math.round(kg) + dir)));
  const handleNext = () => {
    // The stepper shows a value even after "Skip" (null); Next commits what is shown.
    if (goalWeightKg === null) setGoalWeightKg(kg);
    flow.next();
  };
  const handleSkip = () => {
    setGoalWeightKg(null);
    flow.next();
  };

  return (
    <QuizScreen
      bubble={copy.bubble}
      cta={{ label: QUIZ_NEXT, onPress: handleNext }}
      secondary={hold ? undefined : { label: youCopy.targetDown.buttons[1], onPress: handleSkip }}
    >
      <TargetWeightCard
        direction={direction}
        display={display}
        unit={weightUnit}
        view={paceView}
        pace={pace}
        showPace={false}
        showAggressive={false}
        onStep={handleStep}
        onPace={setPace}
      />
    </QuizScreen>
  );
};

export default TargetScreen;
