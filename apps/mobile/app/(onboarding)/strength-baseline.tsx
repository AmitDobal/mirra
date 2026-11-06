import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { QUIZ_NEXT, trainingCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type BaselineLiftId } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { BASELINE_LIFTS, baselineRow, upsertBaseline } from "@/features/onboarding/quiz-v2-model";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { LiftCards } from "@/features/onboarding/v3/training/LiftCards";
import { PickChip } from "@/features/onboarding/v3/training/PickChips";
import {
  baselineOnNext,
  baselineShown,
  baselineStartLift,
} from "@/features/onboarding/v3/training/training-model";
import { useQuizVolt } from "@/features/onboarding/v3/training/use-quiz-volt";

/**
 * S06i — Strength baseline (Get stronger + experience ≥ months). One lift on screen: the
 * chips switch which, the cards always show a value. Next keeps what is shown; Not sure
 * sends null. Up to 4 rows still fit the contract. Volt thinks, cheers on a value.
 */
const StrengthBaselineScreen = () => {
  const c = trainingCopy.baseline;
  const flow = useFlowStep("strength-baseline");
  const rows = useOnboardingStore((s) => s.strengthBaseline);
  const unit = useOnboardingStore((s) => s.weightUnit);
  const setStrengthBaseline = useOnboardingStore((s) => s.setStrengthBaseline);
  const [lift, setLift] = useState<BaselineLiftId>(() => baselineStartLift(rows));
  const react = useQuizVolt({ answered: rows !== null, arrive: "think" });

  const handleNext = () => {
    setStrengthBaseline(baselineOnNext(rows, lift, unit));
    flow.next();
  };

  const handleNotSure = () => {
    setStrengthBaseline(null);
    flow.next();
  };

  return (
    <QuizScreen
      bubble={c.bubble}
      cta={{ label: QUIZ_NEXT, onPress: handleNext }}
      secondary={{ label: c.buttons[1], onPress: handleNotSure }}
    >
      <View accessibilityRole="radiogroup" style={styles.chips}>
        {BASELINE_LIFTS.map((id) => (
          <PickChip
            key={id}
            fill
            role="radio"
            height={40}
            label={c.options[id]}
            selected={id === lift}
            onPress={() => setLift(id)}
          />
        ))}
      </View>
      <View style={styles.cards}>
        <LiftCards
          row={baselineShown(rows, lift, unit)}
          unit={unit}
          repsUnit={c.options.reps}
          onChange={(row) => {
            // Cheer once per lift (first value), not on every stepper press.
            if (!baselineRow(rows, lift)) react("cheer");
            setStrengthBaseline(upsertBaseline(rows, row));
          }}
        />
      </View>
    </QuizScreen>
  );
};

const styles = StyleSheet.create({
  chips: { flexDirection: "row", gap: 10 },
  cards: { marginTop: 24 },
});

export default StrengthBaselineScreen;
