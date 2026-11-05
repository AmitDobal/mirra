import {
  CalendarCheck,
  Dumbbell,
  Flame,
  Medal,
  RefreshCw,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { OnboardingShell, useOnboardingStore, type GoalId } from "@/features/onboarding";
import { ChoiceCardRow } from "@/features/onboarding/components/ChoiceCardRow";
import { GoalMotionCard } from "@/features/onboarding/components/GoalMotionCard";
import { QuizEnter } from "@/features/onboarding/components/QuizEnter";
import { QuizTitle } from "@/features/onboarding/components/QuizTitle";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { goalClipFor } from "@/features/onboarding/quiz-v2-model";
import { markQuizWalked } from "@/features/onboarding/services/submit-guard";
import { color, font, space, type } from "@/theme/tokens";
import { Button } from "@/ui";

const GOAL_ICONS: Record<GoalId, LucideIcon> = {
  lose_fat: Flame,
  build_muscle: Dumbbell,
  recomp: RefreshCw,
  performance: Medal,
  consistent: CalendarCheck,
};

/** S03b — Main goal with the selected goal's looping clip (one player, poster swap). */
const GoalScreen = () => {
  const c = onboardingCopy.goal;
  const flow = useFlowStep("goal");
  const goal = useOnboardingStore((s) => s.goal);
  const setGoal = useOnboardingStore((s) => s.setGoal);

  const handleContinue = () => {
    if (!goal) return;
    markQuizWalked();
    flow.next();
  };

  return (
    <OnboardingShell
      topInset={false}
      footer={<Button label={c.continue} disabled={!goal} onPress={handleContinue} />}
    >
      <QuizTitle title={c.title} sub={c.hint} />
      <QuizEnter index={1} style={styles.motion}>
        <GoalMotionCard clipId={goalClipFor(goal)} />
      </QuizEnter>
      <View accessibilityRole="radiogroup" style={styles.options}>
        {c.options.map((opt, i) => (
          <QuizEnter key={opt.id} index={i + 1}>
            <ChoiceCardRow
              label={opt.label}
              hint={opt.hint}
              Icon={GOAL_ICONS[opt.id]}
              selected={goal === opt.id}
              onPress={() => setGoal(opt.id)}
              tintSelectedIcon
            />
          </QuizEnter>
        ))}
      </View>
      <View style={styles.hint}>
        <SlidersHorizontal size={16} color={color.secondary} />
        <Text style={styles.hintText}>{c.footer}</Text>
      </View>
    </OnboardingShell>
  );
};

const styles = StyleSheet.create({
  motion: { marginTop: space.md },
  options: { marginTop: space.md, gap: space.sm },
  hint: {
    marginTop: space.md,
    paddingVertical: space.xs,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  hintText: {
    fontFamily: font.body,
    fontSize: type.bodySm.size,
    lineHeight: type.bodySm.line,
    color: color.onSurfaceVariant,
  },
});

export default GoalScreen;
