import { CalendarCheck, Dumbbell, Flame, RefreshCw, Trophy, type LucideIcon } from "lucide-react-native";

import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type GoalId } from "@/features/onboarding";
import { useAutoAdvance } from "@/features/onboarding/flow/use-auto-advance";
import { markQuizWalked } from "@/features/onboarding/services/submit-guard";
import { AnswerGrid } from "@/features/onboarding/v3/AnswerGrid";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";

const ICONS: Record<GoalId, LucideIcon> = {
  lose_fat: Flame,
  build_muscle: Dumbbell,
  recomp: RefreshCw,
  performance: Trophy,
  consistent: CalendarCheck,
};

const IDS = Object.keys(youCopy.goal.options) as GoalId[];

/** S03c — Goal: 5 icon tiles, single pick auto-advances (AMI-177: the pick marks the quiz walked). */
const GoalScreen = () => {
  const c = youCopy.goal;
  const { pick, showNext, flow } = useAutoAdvance("goal");
  const goal = useOnboardingStore((s) => s.goal);
  const setGoal = useOnboardingStore((s) => s.setGoal);

  return (
    <QuizScreen
      bubble={c.bubble}
      cta={showNext ? { label: QUIZ_NEXT, disabled: !goal, onPress: flow.next } : undefined}
    >
      <AnswerGrid
        items={IDS.map((id) => ({ id, label: c.options[id], Icon: ICONS[id] }))}
        isSelected={(id) => goal === id}
        onPick={(id) =>
          pick(() => {
            markQuizWalked();
            setGoal(id);
          })
        }
      />
    </QuizScreen>
  );
};

export default GoalScreen;
