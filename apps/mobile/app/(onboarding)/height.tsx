import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type HeightUnit } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { heightA11y, heightDisplay, stepHeightCm } from "@/features/onboarding/height-input";
import { NumberStepper } from "@/features/onboarding/v3/NumberStepper";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";

const UNITS: readonly HeightUnit[] = ["ft", "cm"];

/** S05e — Height (numeric + ft/cm, sticky Next). */
const HeightScreen = () => {
  const c = youCopy.height;
  const flow = useFlowStep("height");
  const heightCm = useOnboardingStore((s) => s.heightCm);
  const heightUnit = useOnboardingStore((s) => s.heightUnit);
  const setHeightCm = useOnboardingStore((s) => s.setHeightCm);
  const setHeightUnit = useOnboardingStore((s) => s.setHeightUnit);

  return (
    <QuizScreen bubble={c.bubble} cta={{ label: QUIZ_NEXT, onPress: flow.next }}>
      <NumberStepper
        name="height"
        value={heightDisplay(heightCm, heightUnit)}
        valueA11y={heightA11y(heightCm, heightUnit)}
        onStep={(dir) => setHeightCm(stepHeightCm(heightCm, heightUnit, dir))}
        units={UNITS}
        activeUnit={heightUnit}
        onUnit={setHeightUnit}
      />
    </QuizScreen>
  );
};

export default HeightScreen;
