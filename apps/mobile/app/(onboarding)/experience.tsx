import { StyleSheet, View } from "react-native";

import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type ExperienceId } from "@/features/onboarding";
import { useAutoAdvance } from "@/features/onboarding/flow/use-auto-advance";
import { AnswerRow } from "@/features/onboarding/v3/AnswerRow";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { SignalBars } from "@/features/onboarding/v3/you/SignalBars";
import { useVoltScene } from "@/features/volt";

const LEVEL: Record<ExperienceId, 1 | 2 | 3 | 4> = { new: 1, some_months: 2, one_two_years: 3, three_plus: 4 };
const IDS = Object.keys(youCopy.experience.options) as ExperienceId[];

/** S04c — Experience (right after goal, PM lock): 4 rows with signal bars, auto-advance. */
const ExperienceScreen = () => {
  const c = youCopy.experience;
  const { pick, showNext, flow } = useAutoAdvance("experience");
  const experience = useOnboardingStore((s) => s.experience);
  const setExperience = useOnboardingStore((s) => s.setExperience);
  // The store prefills a default; only a real pick shows as selected.
  const touched = useOnboardingStore((s) => s.touched.experience === true);
  const picked = touched ? experience : null;
  useVoltScene({ slot: "quiz", nudge: { answered: touched } });

  return (
    <QuizScreen
      bubble={c.bubble}
      cta={showNext ? { label: QUIZ_NEXT, disabled: !picked, onPress: flow.next } : undefined}
    >
      <View accessibilityRole="radiogroup" style={styles.list}>
        {IDS.map((id) => (
          <AnswerRow
            key={id}
            label={c.options[id]}
            glyph={<SignalBars level={LEVEL[id]} selected={picked === id} />}
            selected={picked === id}
            onPress={() => pick(() => setExperience(id))}
          />
        ))}
      </View>
    </QuizScreen>
  );
};

const styles = StyleSheet.create({ list: { gap: 10 } });

export default ExperienceScreen;
