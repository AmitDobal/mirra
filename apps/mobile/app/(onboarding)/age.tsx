import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { NumberStepper } from "@/features/onboarding/v3/NumberStepper";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";

const MIN_AGE = 13;
const MAX_AGE = 90;

/** S05d — Age (numeric, sticky Next). Minors lose pace + mirror via the flow table. */
const AgeScreen = () => {
  const c = youCopy.age;
  const flow = useFlowStep("age");
  const age = useOnboardingStore((s) => s.age);
  const setAge = useOnboardingStore((s) => s.setAge);

  return (
    <QuizScreen bubble={c.bubble} cta={{ label: QUIZ_NEXT, onPress: flow.next }}>
      <NumberStepper
        name="age"
        value={`${age}`}
        unit={c.options.unit}
        onStep={(dir) => setAge(Math.min(MAX_AGE, Math.max(MIN_AGE, age + dir)))}
      />
    </QuizScreen>
  );
};

export default AgeScreen;
