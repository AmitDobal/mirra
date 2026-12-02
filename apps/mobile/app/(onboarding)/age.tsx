import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { AgeWheel } from "@/features/onboarding/v3/you/AgeWheel";
import { useVoltGlance } from "@/features/onboarding/v3/you/use-volt-glance";
import { glance } from "@/features/onboarding/v3/you/you-models";
import { useVoltScene } from "@/features/volt";

/** S05d — Age wheel (sticky Next); Volt's eyes track the value. Minors lose pace + mirror via the flow table. */
const AgeScreen = () => {
  const c = youCopy.age;
  const flow = useFlowStep("age");
  const age = useOnboardingStore((s) => s.age);
  const setAge = useOnboardingStore((s) => s.setAge);
  const look = useVoltGlance();
  useVoltScene({ slot: "quiz" });

  return (
    <QuizScreen bubble={c.bubble} scroll={false} cta={{ label: QUIZ_NEXT, onPress: flow.next }}>
      <AgeWheel
        value={age}
        unit={c.options.unit}
        onChange={(next) => {
          look(glance(age, next, "y"));
          setAge(next);
        }}
      />
    </QuizScreen>
  );
};

export default AgeScreen;
