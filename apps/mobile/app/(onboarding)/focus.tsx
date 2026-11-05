import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore } from "@/features/onboarding";
import { FocusAreaPicker } from "@/features/onboarding/components/FocusAreaPicker";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { focusAreaOrder } from "@/features/onboarding/flow/variants";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";

/** S06h — Focus areas (max 3, anatomy preview), multi-pick: sticky Next + Skip. */
const FocusScreen = () => {
  const c = youCopy.focus;
  const flow = useFlowStep("focus");
  const focusAreas = useOnboardingStore((s) => s.focusAreas);
  const toggleFocusArea = useOnboardingStore((s) => s.toggleFocusArea);
  const setFocusAreas = useOnboardingStore((s) => s.setFocusAreas);

  const handleSkip = () => {
    setFocusAreas([]);
    flow.next();
  };

  return (
    <QuizScreen
      bubble={c.bubble}
      cta={{ label: QUIZ_NEXT, onPress: flow.next }}
      secondary={{ label: c.buttons[1], onPress: handleSkip }}
    >
      <FocusAreaPicker
        sex={flow.ctx.sex}
        order={focusAreaOrder(flow.ctx.sex)}
        selected={focusAreas}
        onToggle={toggleFocusArea}
      />
    </QuizScreen>
  );
};

export default FocusScreen;
