import { useState } from "react";
import { StyleSheet, TextInput } from "react-native";

import { QUIZ_NEXT, planCopy } from "@/content/onboarding-v3";
import { useOnboardingStore } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { AVOID_WORDS } from "@/features/onboarding/v3/plan/plan-model";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import {
  avoidTypedRoom,
  setAvoidTyped,
  splitAvoid,
  toggleAvoidWord,
} from "@/features/onboarding/v3/training/chip-notes";
import { PickChips } from "@/features/onboarding/v3/training/PickChips";
import { useQuizVolt } from "@/features/onboarding/v3/training/use-quiz-volt";
import { color, font, radius, space, type } from "@/theme/tokens";

type AvoidId = keyof typeof planCopy.avoid.options;

const IDS = Object.keys(planCopy.avoid.options) as AvoidId[];
const wordOf = (id: AvoidId) => planCopy.avoid.options[id].toLowerCase();

/**
 * S09g — Anything you won't eat: chips write their word into `foodsToAvoid` ("peanuts,
 * pork"; the API's diet guard reads these words), Other opens free text that chips never
 * overwrite. "Nothing" clears it and moves on.
 */
const AvoidScreen = () => {
  const c = planCopy.avoid;
  const flow = useFlowStep("avoid");
  const foods = useOnboardingStore((s) => s.foodsToAvoid);
  const setFoods = useOnboardingStore((s) => s.setFoodsToAvoid);
  const { picked, typed } = splitAvoid(foods, AVOID_WORDS);
  const [other, setOther] = useState(typed.trim().length > 0);
  useQuizVolt({ answered: foods.trim().length > 0 });

  const handleNothing = () => {
    setFoods("");
    flow.next();
  };

  const toggle = (id: AvoidId) => {
    if (id !== "other") return setFoods(toggleAvoidWord(foods, wordOf(id), AVOID_WORDS));
    if (other) setFoods(setAvoidTyped(foods, AVOID_WORDS, ""));
    setOther(!other);
  };

  return (
    <QuizScreen
      bubble={c.bubble}
      cta={{ label: QUIZ_NEXT, onPress: flow.next }}
      secondary={{ label: c.buttons[1], onPress: handleNothing }}
    >
      <PickChips
        check
        items={IDS.map((id) => ({ id, label: c.options[id] }))}
        isSelected={(id) => (id === "other" ? other : picked.includes(wordOf(id)))}
        onToggle={toggle}
      />
      {other ? (
        <TextInput
          autoFocus
          accessibilityLabel={c.options.other}
          placeholder={c.placeholder}
          placeholderTextColor={color.outline}
          value={typed}
          onChangeText={(text) => setFoods(setAvoidTyped(foods, AVOID_WORDS, text))}
          maxLength={avoidTypedRoom(foods, AVOID_WORDS)}
          returnKeyType="done"
          style={styles.input}
        />
      ) : null}
    </QuizScreen>
  );
};

const styles = StyleSheet.create({
  input: {
    marginTop: space.lg,
    height: 56,
    paddingHorizontal: 20,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
    fontFamily: font.body,
    fontSize: type.bodyMd.size,
    color: color.onSurface,
  },
});

export default AvoidScreen;
