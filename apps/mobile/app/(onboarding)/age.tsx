import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { AgeWheel } from "@/features/onboarding/v3/you/AgeWheel";

/** Age wheel (sticky Next). Minors lose pace + mirror via the flow table. */
const AgeScreen = () => {
  const c = youCopy.age;
  const flow = useFlowStep("age");
  const age = useOnboardingStore((s) => s.age);
  const setAge = useOnboardingStore((s) => s.setAge);

  return (
    <QuizScreen bubble={c.bubble} scroll={false} cta={{ label: QUIZ_NEXT, onPress: flow.next }}>
      <AgeWheel
        value={age}
        unit={c.options.unit}
        onChange={(next) => {
          setAge(next);
        }}
      />
    </QuizScreen>
  );
};

export default AgeScreen;
