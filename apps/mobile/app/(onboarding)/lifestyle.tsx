import { StyleSheet, TextInput } from "react-native";

import { lifestylePhrase, QUIZ_NEXT, trainingCopy } from "@/content/onboarding-v3";
import { useOnboardingStore } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { hasPhrase, togglePhrase } from "@/features/onboarding/v3/chip-text";
import { ChipGroup } from "@/features/onboarding/v3/ChipGroup";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { color, font, radius, space, type } from "@/theme/tokens";

const MAX = 2000;

/**
 * S09d — Anything about your days: 7 chips (each appends a phrase to `lifestyleNotes`, no
 * contract change) + free text. Optional: Skip clears it. The cycle toggle moved to S09e.
 */
const LifestyleScreen = () => {
  const c = trainingCopy.lifestyle;
  const flow = useFlowStep("lifestyle");
  const notes = useOnboardingStore((s) => s.lifestyleNotes);
  const setNotes = useOnboardingStore((s) => s.setLifestyleNotes);
  const chips = Object.entries(c.options).map(([id, label]) => ({ id, label }));

  const handleSkip = () => {
    setNotes("");
    flow.next();
  };

  return (
    <QuizScreen
      bubble={c.bubble}
      cta={{ label: QUIZ_NEXT, onPress: flow.next }}
      secondary={{ label: c.buttons[1], onPress: handleSkip }}
    >
      <ChipGroup
        items={chips}
        isSelected={(id) => hasPhrase(notes, lifestylePhrase(c.options[id as keyof typeof c.options]))}
        onToggle={(id) => setNotes(togglePhrase(notes, lifestylePhrase(c.options[id as keyof typeof c.options])))}
      />
      <TextInput
        accessibilityLabel={c.bubble}
        multiline
        textAlignVertical="top"
        maxLength={MAX}
        placeholder={c.placeholder}
        placeholderTextColor={color.outline}
        value={notes}
        onChangeText={setNotes}
        style={styles.input}
      />
    </QuizScreen>
  );
};

const styles = StyleSheet.create({
  input: {
    marginTop: space.lg,
    height: 120,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHighest,
    backgroundColor: color.surfaceContainerHigh,
    fontFamily: font.body,
    fontSize: type.bodyMd.size,
    lineHeight: type.bodyMd.line,
    color: color.onSurface,
  },
});

export default LifestyleScreen;
