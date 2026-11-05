import { StyleSheet, TextInput } from "react-native";

import { QUIZ_NEXT, planCopy } from "@/content/onboarding-v3";
import { CUISINE_OPTIONS } from "@/content/cuisines";
import { useOnboardingStore } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { ChipGroup } from "@/features/onboarding/v3/ChipGroup";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { color, font, radius, space, type } from "@/theme/tokens";

/** S09h — Food you love (required, min 1). Other → free text for AI context. */
const CuisineScreen = () => {
  const c = planCopy.cuisine;
  const flow = useFlowStep("cuisine");
  const cuisines = useOnboardingStore((s) => s.cuisines);
  const cuisineOther = useOnboardingStore((s) => s.cuisineOther);
  const toggleCuisine = useOnboardingStore((s) => s.toggleCuisine);
  const setCuisineOther = useOnboardingStore((s) => s.setCuisineOther);

  const otherSelected = cuisines.includes("other");
  const canContinue = cuisines.length > 0 && (!otherSelected || cuisineOther.trim().length > 0);

  return (
    <QuizScreen bubble={c.bubble} cta={{ label: QUIZ_NEXT, disabled: !canContinue, onPress: flow.next }}>
      <ChipGroup items={CUISINE_OPTIONS} isSelected={(id) => cuisines.includes(id)} onToggle={toggleCuisine} />
      {otherSelected ? (
        <TextInput
          accessibilityLabel={c.options.other}
          placeholder={c.placeholder}
          placeholderTextColor={color.outline}
          value={cuisineOther}
          onChangeText={setCuisineOther}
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
    fontSize: type.bodyMd.size,
    color: color.onSurface,
  },
});

export default CuisineScreen;
