import { CircleDashed, Mars, Venus, type LucideIcon } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type SexId } from "@/features/onboarding";
import { useAutoAdvance } from "@/features/onboarding/flow/use-auto-advance";
import { AnswerRow } from "@/features/onboarding/v3/AnswerRow";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { useVoltScene } from "@/features/volt";

const ICONS: Record<SexId, LucideIcon> = { female: Venus, male: Mars, prefer_not: CircleDashed };
const IDS = Object.keys(youCopy.sex.options) as SexId[];

/** S05c — Sex (split from S05): 3 rows, single pick auto-advances; never defaults. */
const SexScreen = () => {
  const c = youCopy.sex;
  const { pick, showNext, flow } = useAutoAdvance("sex");
  const sex = useOnboardingStore((s) => s.sex);
  const setSex = useOnboardingStore((s) => s.setSex);
  useVoltScene({ slot: "quiz", nudge: { answered: sex != null } });

  return (
    <QuizScreen
      bubble={c.bubble}
      cta={showNext ? { label: QUIZ_NEXT, disabled: sex == null, onPress: flow.next } : undefined}
    >
      <View accessibilityRole="radiogroup" style={styles.list}>
        {IDS.map((id) => (
          <AnswerRow
            key={id}
            label={c.options[id]}
            Icon={ICONS[id]}
            selected={sex === id}
            onPress={() => pick(() => setSex(id))}
          />
        ))}
      </View>
    </QuizScreen>
  );
};

const styles = StyleSheet.create({ list: { gap: 10 } });

export default SexScreen;
