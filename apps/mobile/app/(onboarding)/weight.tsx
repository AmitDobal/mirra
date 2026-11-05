import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type WeightUnit } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { LB_PER_KG } from "@/features/onboarding/quiz-v2-model";
import { NumberStepper } from "@/features/onboarding/v3/NumberStepper";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";

const UNITS: readonly WeightUnit[] = ["lb", "kg"];
const MIN_KG = 35;
const MAX_KG = 250;

/** S05f — Weight today (numeric + lb/kg, sticky Next). Steps 1 kg or 1 lb. */
const WeightScreen = () => {
  const c = youCopy.weight;
  const flow = useFlowStep("weight");
  const weightKg = useOnboardingStore((s) => s.weightKg);
  const weightUnit = useOnboardingStore((s) => s.weightUnit);
  const setWeightKg = useOnboardingStore((s) => s.setWeightKg);
  const setWeightUnit = useOnboardingStore((s) => s.setWeightUnit);

  const shown = weightUnit === "kg" ? Math.round(weightKg) : Math.round(weightKg * LB_PER_KG);
  const step = (dir: 1 | -1) => {
    const next = weightUnit === "kg" ? Math.round(weightKg) + dir : (shown + dir) / LB_PER_KG;
    setWeightKg(Math.min(MAX_KG, Math.max(MIN_KG, next)));
  };

  return (
    <QuizScreen bubble={c.bubble} cta={{ label: QUIZ_NEXT, onPress: flow.next }}>
      <NumberStepper
        name="weight"
        value={`${shown}`}
        unit={weightUnit}
        onStep={step}
        units={UNITS}
        activeUnit={weightUnit}
        onUnit={setWeightUnit}
      />
    </QuizScreen>
  );
};

export default WeightScreen;
