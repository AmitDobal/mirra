import { Trophy } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { strengthBaselineCopy as c } from "@/content/onboarding-flow";
import { OnboardingShell, useOnboardingStore } from "@/features/onboarding";
import { BaselineLiftRow } from "@/features/onboarding/components/BaselineLiftRow";
import { QuizEnter } from "@/features/onboarding/components/QuizEnter";
import { QuizTitle } from "@/features/onboarding/components/QuizTitle";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import {
  BASELINE_LIFTS,
  baselineRow,
  clearBaseline,
  startRow,
  upsertBaseline,
} from "@/features/onboarding/quiz-v2-model";
import { color, font, radius, space, type } from "@/theme/tokens";
import { Button } from "@/ui";

/**
 * S06c — Strength baseline (Get stronger + experience ≥ months). Optional: rows start
 * collapsed ("Add set"); "Not sure yet" sends `strengthBaseline: null`.
 */
const StrengthBaselineScreen = () => {
  const flow = useFlowStep("strength-baseline");
  const rows = useOnboardingStore((s) => s.strengthBaseline);
  const unit = useOnboardingStore((s) => s.weightUnit);
  const setStrengthBaseline = useOnboardingStore((s) => s.setStrengthBaseline);

  const handleNotSure = () => {
    setStrengthBaseline(null);
    flow.next();
  };

  return (
    <OnboardingShell
      topInset={false}
      footer={
        <>
          <Button label={c.continue} onPress={flow.next} />
          <Button label={c.notSure} variant="ghost" onPress={handleNotSure} />
        </>
      }
    >
      <QuizTitle eyebrow={c.eyebrow} title={c.title} sub={c.sub} />
      <View style={styles.list}>
        {BASELINE_LIFTS.map((lift, i) => (
          <QuizEnter key={lift} index={i + 1}>
            <BaselineLiftRow
              lift={lift}
              row={baselineRow(rows, lift)}
              unit={unit}
              onAdd={() => setStrengthBaseline(upsertBaseline(rows, startRow(lift, unit)))}
              onChange={(row) => setStrengthBaseline(upsertBaseline(rows, row))}
              onClear={() => setStrengthBaseline(clearBaseline(rows, lift))}
            />
          </QuizEnter>
        ))}
      </View>
      <View style={styles.note}>
        <View style={styles.noteIcon}>
          <Trophy size={16} color={color.secondary} />
        </View>
        <Text style={styles.noteText}>{c.tierNote}</Text>
      </View>
    </OnboardingShell>
  );
};

const styles = StyleSheet.create({
  list: { marginTop: space.lg, gap: 12 },
  note: { marginTop: space.md, flexDirection: "row", alignItems: "center", gap: 12 },
  noteIcon: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.secondaryContainer,
  },
  noteText: {
    flex: 1,
    fontFamily: font.body,
    fontSize: type.bodySm.size,
    lineHeight: type.bodySm.line,
    color: color.onSurfaceVariant,
  },
});

export default StrengthBaselineScreen;
