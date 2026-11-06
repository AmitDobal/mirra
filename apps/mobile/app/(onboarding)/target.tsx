import { useMemo } from "react";

import { QUIZ_NEXT, targetHoldCopy, youCopy } from "@/content/onboarding-v3";
import { weightText } from "@/features/goal/goal-format";
import { useOnboardingStore } from "@/features/onboarding";
import { TARGET_DIRECTION, targetRange } from "@/features/onboarding/flow/flow-defaults";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { LimePill } from "@/features/onboarding/v3/you/LimePill";
import { MeasureRuler } from "@/features/onboarding/v3/you/MeasureRuler";
import { useVoltGlance } from "@/features/onboarding/v3/you/use-volt-glance";
import {
  glance,
  holdBand,
  rulerToWeightKg,
  targetDelta,
  weightSpec,
  weightToRuler,
} from "@/features/onboarding/v3/you/you-models";
import { useVoltScene } from "@/features/volt";

const label = (v: number) => `${v}`;

/**
 * S06e — Goal weight ruler by direction (down / up) with the delta pill and Skip; hold
 * (recomp) asks "Stay near 158 lb?" with the ±band pill and no Skip. Pace is S06f.
 */
const TargetScreen = () => {
  const flow = useFlowStep("target");
  const goalWeightKg = useOnboardingStore((s) => s.goalWeightKg);
  const weightKg = useOnboardingStore((s) => s.weightKg);
  const heightCm = useOnboardingStore((s) => s.heightCm);
  const weightUnit = useOnboardingStore((s) => s.weightUnit);
  const setGoalWeightKg = useOnboardingStore((s) => s.setGoalWeightKg);
  const look = useVoltGlance();
  useVoltScene({ slot: "quiz" });

  const direction = TARGET_DIRECTION[flow.ctx.goal] ?? "hold";
  const hold = direction === "hold";
  const copy = hold ? targetHoldCopy(weightText(weightKg, weightUnit)) : direction === "up" ? youCopy.targetUp : youCopy.targetDown;
  const range = targetRange(direction, weightKg, heightCm);
  // A stored goal outside this direction's range (the goal changed) restarts at the default.
  const kg =
    goalWeightKg !== null && goalWeightKg >= range.min && goalWeightKg <= range.max ? goalWeightKg : range.initial;
  const spec = useMemo(() => weightSpec(weightUnit, range.min, range.max), [weightUnit, range.min, range.max]);
  const value = weightToRuler(kg, weightUnit);
  const pill = hold ? holdBand(weightKg, weightUnit) : targetDelta(weightKg, kg, weightUnit);

  const handleNext = () => {
    // The ruler shows a value even after "Skip" (null) or a clamp; Next commits what is shown.
    if (goalWeightKg !== kg) setGoalWeightKg(kg);
    flow.next();
  };
  const handleSkip = () => {
    setGoalWeightKg(null);
    flow.next();
  };

  return (
    <QuizScreen
      bubble={copy.bubble}
      scroll={false}
      cta={{ label: QUIZ_NEXT, onPress: handleNext }}
      secondary={hold ? undefined : { label: youCopy.targetDown.buttons[1], onPress: handleSkip }}
    >
      <MeasureRuler
        name="goal weight"
        big={`${value}`}
        unit={weightUnit}
        valueA11y={`${value} ${weightUnit === "lb" ? "pounds" : "kilograms"}${pill ? `, ${pill}` : ""}`}
        pill={pill ? <LimePill text={pill} /> : undefined}
        spec={spec}
        value={value}
        label={label}
        onChange={(v) => {
          look(glance(value, v, "x"));
          setGoalWeightKg(rulerToWeightKg(v, weightUnit));
        }}
      />
    </QuizScreen>
  );
};

export default TargetScreen;
