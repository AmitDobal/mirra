import { Signal, SignalHigh, SignalLow, SignalMedium, type LucideIcon } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type ExperienceId } from "@/features/onboarding";
import { useAutoAdvance } from "@/features/onboarding/flow/use-auto-advance";
import { AnswerRow } from "@/features/onboarding/v3/AnswerRow";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";

const ICONS: Record<ExperienceId, LucideIcon> = {
  new: SignalLow,
  some_months: SignalMedium,
  one_two_years: SignalHigh,
  three_plus: Signal,
};

const IDS = Object.keys(youCopy.experience.options) as ExperienceId[];

/** S04c — Experience (right after goal, PM lock): 4 rows with signal bars, auto-advance. */
const ExperienceScreen = () => {
  const c = youCopy.experience;
  const { pick, showNext, flow } = useAutoAdvance("experience");
  const experience = useOnboardingStore((s) => s.experience);
  const setExperience = useOnboardingStore((s) => s.setExperience);

  return (
    <QuizScreen
      bubble={c.bubble}
      cta={showNext ? { label: QUIZ_NEXT, disabled: !experience, onPress: flow.next } : undefined}
    >
      <View accessibilityRole="radiogroup" style={styles.list}>
        {IDS.map((id) => (
          <AnswerRow
            key={id}
            label={c.options[id]}
            Icon={ICONS[id]}
            selected={experience === id}
            onPress={() => pick(() => setExperience(id))}
          />
        ))}
      </View>
    </QuizScreen>
  );
};

const styles = StyleSheet.create({ list: { gap: 12 } });

export default ExperienceScreen;
