import { CalendarCheck, Dumbbell, Flame, Sparkles, Trophy, type LucideIcon } from "lucide-react-native";

import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type GoalId } from "@/features/onboarding";
import { useAutoAdvance } from "@/features/onboarding/flow/use-auto-advance";
import { markQuizWalked } from "@/features/onboarding/services/submit-guard";
import { AnswerList } from "@/features/onboarding/v3/AnswerList";
import { AnswerRow } from "@/features/onboarding/v3/AnswerRow";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";

const ICONS: Record<GoalId, LucideIcon> = {
  lose_fat: Flame,
  build_muscle: Dumbbell,
  recomp: Sparkles,
  performance: Trophy,
  consistent: CalendarCheck,
};

const IDS = Object.keys(youCopy.goal.options) as GoalId[];

/**
 * Goal: five equal rows (audit O-03: a 2 × 2 + 1 grid made the fifth look like another kind
 * of thing). Single pick auto-advances and Volt cheers. AMI-177: the pick marks the quiz walked.
 */
const GoalScreen = () => {
  const c = youCopy.goal;
  const { pick, showNext, flow } = useAutoAdvance("goal");
  const goal = useOnboardingStore((s) => s.goal);
  const setGoal = useOnboardingStore((s) => s.setGoal);
  // The store prefills a default goal; only a real pick shows as selected.
  const touched = useOnboardingStore((s) => s.touched.goal === true);
  const picked = touched ? goal : null;

  return (
    <QuizScreen
      bubble={c.bubble}
      cta={showNext ? { label: QUIZ_NEXT, disabled: !picked, onPress: flow.next } : undefined}
    >
      <AnswerList>
        {IDS.map((id) => (
          <AnswerRow
            key={id}
            label={c.options[id]}
            Icon={ICONS[id]}
            selected={picked === id}
            onPress={() =>
              pick(() => {
                markQuizWalked();
                setGoal(id);
              })
            }
          />
        ))}
      </AnswerList>
    </QuizScreen>
  );
};

export default GoalScreen;
