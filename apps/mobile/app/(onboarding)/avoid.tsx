import { useState } from "react";
import { StyleSheet, TextInput } from "react-native";

import { QUIZ_NEXT, planCopy } from "@/content/onboarding-v3";
import { useOnboardingStore } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { avoidOther, hasAvoid, setAvoidOther, toggleAvoid } from "@/features/onboarding/v3/chip-text";
import { ChipGroup } from "@/features/onboarding/v3/ChipGroup";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { color, font, radius, space, type } from "@/theme/tokens";

type AvoidId = keyof typeof planCopy.avoid.options;

/**
 * S09g — Anything you won't eat (split from S09): chips build the existing `foodsToAvoid`
 * string (no contract change); Other opens free text. "Nothing" clears it and moves on.
 */
const AvoidScreen = () => {
  const c = planCopy.avoid;
  const flow = useFlowStep("avoid");
  const foods = useOnboardingStore((s) => s.foodsToAvoid);
  const setFoods = useOnboardingStore((s) => s.setFoodsToAvoid);
  const chipLabels = Object.entries(c.options)
    .filter(([id]) => id !== "other")
    .map(([, label]) => label);
  const typed = avoidOther(foods, chipLabels);
  const [other, setOther] = useState(typed.length > 0);
  const items = (Object.keys(c.options) as AvoidId[]).map((id) => ({ id, label: c.options[id] }));

  const handleNothing = () => {
    setFoods("");
    flow.next();
  };

  return (
    <QuizScreen
      bubble={c.bubble}
      cta={{ label: QUIZ_NEXT, onPress: flow.next }}
      secondary={{ label: c.buttons[1], onPress: handleNothing }}
    >
      <ChipGroup
        items={items}
        isSelected={(id) => (id === "other" ? other : hasAvoid(foods, c.options[id]))}
        onToggle={(id) => {
          if (id !== "other") return setFoods(toggleAvoid(foods, c.options[id]));
          if (other) setFoods(setAvoidOther(foods, chipLabels, ""));
          setOther(!other);
        }}
      />
      {other ? (
        <TextInput
          accessibilityLabel={c.options.other}
          placeholder={c.placeholder}
          placeholderTextColor={color.outline}
          value={typed}
          onChangeText={(text) => setFoods(setAvoidOther(foods, chipLabels, text))}
          maxLength={200}
          style={styles.input}
        />
      ) : null}
    </QuizScreen>
  );
};

const styles = StyleSheet.create({
  input: {
    marginTop: space.lg,
    minHeight: space.touch,
    paddingHorizontal: space.md,
    borderRadius: radius.DEFAULT,
    backgroundColor: color.surfaceContainerHigh,
    fontFamily: font.body,
    fontSize: type.bodyLg.size,
    color: color.onSurface,
  },
});

export default AvoidScreen;
