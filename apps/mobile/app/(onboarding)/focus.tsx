import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { focusAreaOrder } from "@/features/onboarding/flow/variants";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { FocusPicker } from "@/features/onboarding/v3/you/FocusPicker";

/** S06h — Focus areas: tappable anatomy + chips (max 3), sticky Next + Skip; Volt's eyes follow taps. */
const FocusScreen = () => {
  const c = youCopy.focus;
  const flow = useFlowStep("focus");
  const focusAreas = useOnboardingStore((s) => s.focusAreas);
  const toggleFocusArea = useOnboardingStore((s) => s.toggleFocusArea);
  const setFocusAreas = useOnboardingStore((s) => s.setFocusAreas);
  const order = focusAreaOrder(flow.ctx.sex);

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
      <FocusPicker
        sex={flow.ctx.sex}
        order={order}
        labels={c.options}
        selected={focusAreas}
        onToggle={(id, index) => {
          toggleFocusArea(id);
        }}
      />
    </QuizScreen>
  );
};

export default FocusScreen;
