import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { QUIZ_NEXT, trainingCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type BaselineLiftId } from "@/features/onboarding";
import { BaselineLiftRow } from "@/features/onboarding/components/BaselineLiftRow";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import {
  BASELINE_LIFTS,
  baselineRow,
  clearBaseline,
  startRow,
  upsertBaseline,
} from "@/features/onboarding/quiz-v2-model";
import { AnswerGrid } from "@/features/onboarding/v3/AnswerGrid";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { space } from "@/theme/tokens";

/**
 * S06i — Strength baseline (Get stronger + experience ≥ months). One lift on screen (PM lock);
 * the lift chips switch which. Up to 4 rows still fit the contract; "Not sure" sends null.
 */
const StrengthBaselineScreen = () => {
  const c = trainingCopy.baseline;
  const flow = useFlowStep("strength-baseline");
  const rows = useOnboardingStore((s) => s.strengthBaseline);
  const unit = useOnboardingStore((s) => s.weightUnit);
  const setStrengthBaseline = useOnboardingStore((s) => s.setStrengthBaseline);
  const [lift, setLift] = useState<BaselineLiftId>(rows?.[0]?.lift ?? "bench_press");

  const handleNotSure = () => {
    setStrengthBaseline(null);
    flow.next();
  };

  return (
    <QuizScreen
      bubble={c.bubble}
      cta={{ label: QUIZ_NEXT, onPress: flow.next }}
      secondary={{ label: c.buttons[1], onPress: handleNotSure }}
    >
      <AnswerGrid
        items={BASELINE_LIFTS.map((id) => ({ id, label: c.options[id] }))}
        layout="center"
        isSelected={(id) => id === lift}
        onPick={setLift}
      />
      <View style={styles.row}>
        <BaselineLiftRow
          lift={lift}
          row={baselineRow(rows, lift)}
          unit={unit}
          onAdd={() => setStrengthBaseline(upsertBaseline(rows, startRow(lift, unit)))}
          onChange={(row) => setStrengthBaseline(upsertBaseline(rows, row))}
          onClear={() => setStrengthBaseline(clearBaseline(rows, lift))}
        />
      </View>
    </QuizScreen>
  );
};

const styles = StyleSheet.create({ row: { marginTop: space.lg } });

export default StrengthBaselineScreen;
