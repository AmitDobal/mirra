import { Minus, Waves } from "lucide-react-native";

import { QUIZ_NEXT, trainingCopy } from "@/content/onboarding-v3";
import { useOnboardingStore } from "@/features/onboarding";
import { useAutoAdvance } from "@/features/onboarding/flow/use-auto-advance";
import { AnswerGrid } from "@/features/onboarding/v3/AnswerGrid";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { useQuizVolt } from "@/features/onboarding/v3/training/use-quiz-volt";

/**
 * S09e — Cycle (female only, optional). Yes / No tiles auto-advance. PM lock: "Nothing's
 * tracked." sits behind the bubble's info button, not in the bubble.
 */
const CycleScreen = () => {
  const c = trainingCopy.cycle;
  const { pick, showNext, flow } = useAutoAdvance("cycle");
  const cycleAware = useOnboardingStore((s) => s.cycleAware);
  const touched = useOnboardingStore((s) => s.touched.cycleAware === true);
  const setCycleAware = useOnboardingStore((s) => s.setCycleAware);
  useQuizVolt({ answered: touched });

  return (
    <QuizScreen
      bubble={c.bubble}
      info={c.info}
      cta={showNext ? { label: QUIZ_NEXT, onPress: flow.next } : undefined}
    >
      <AnswerGrid
        layout="center"
        items={[
          { id: "yes", label: c.options.yes, Icon: Waves },
          { id: "no", label: c.options.no, Icon: Minus },
        ]}
        isSelected={(id) => touched && (id === "yes") === cycleAware}
        onPick={(id) => pick(() => setCycleAware(id === "yes"))}
      />
    </QuizScreen>
  );
};

export default CycleScreen;
