import { useEffect, useMemo } from "react";

import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type WeightUnit } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { MeasureRuler } from "@/features/onboarding/v3/you/MeasureRuler";
import { useVoltGlance } from "@/features/onboarding/v3/you/use-volt-glance";
import {
  bodyDefaults,
  glance,
  rulerToWeightKg,
  weightSpec,
  weightToRuler,
} from "@/features/onboarding/v3/you/you-models";
import { useVoltScene } from "@/features/volt";

const UNITS: readonly WeightUnit[] = ["lb", "kg"];
const label = (v: number) => `${v}`;

/** S05f — Weight today: ruler + lb/kg (sticky Next). First visit: default by sex, lb (Stitch). */
const WeightScreen = () => {
  const c = youCopy.weight;
  const flow = useFlowStep("weight");
  const weightKg = useOnboardingStore((s) => s.weightKg);
  const weightUnit = useOnboardingStore((s) => s.weightUnit);
  const setWeightKg = useOnboardingStore((s) => s.setWeightKg);
  const setWeightUnit = useOnboardingStore((s) => s.setWeightUnit);
  const look = useVoltGlance();
  useVoltScene({ slot: "quiz" });

  useEffect(() => {
    const s = useOnboardingStore.getState();
    if (s.touched.weightKg) return;
    setWeightUnit("lb");
    setWeightKg(bodyDefaults(s.sex).weightKg);
  }, [setWeightKg, setWeightUnit]);

  const spec = useMemo(() => weightSpec(weightUnit), [weightUnit]);
  const value = weightToRuler(weightKg, weightUnit);

  return (
    <QuizScreen bubble={c.bubble} scroll={false} cta={{ label: QUIZ_NEXT, onPress: flow.next }}>
      <MeasureRuler
        name="weight"
        big={`${value}`}
        unit={weightUnit}
        valueA11y={`${value} ${weightUnit === "lb" ? "pounds" : "kilograms"}`}
        units={UNITS}
        activeUnit={weightUnit}
        onUnit={setWeightUnit}
        spec={spec}
        value={value}
        label={label}
        onChange={(v) => {
          look(glance(value, v, "x"));
          setWeightKg(rulerToWeightKg(v, weightUnit));
        }}
      />
    </QuizScreen>
  );
};

export default WeightScreen;
