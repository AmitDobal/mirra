import { Text, TextInput, View } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import {
  OnboardingShell,
  QuizEyebrow,
  useOnboardingStore,
} from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { haptics } from "@/lib/haptics";
import { QuizEnter } from "@/features/onboarding/components/QuizEnter";
import { color } from "@/theme/tokens";
import { Button, Chip } from "@/ui";
import { sx } from "@/theme/sx";

/** S09 — Diet prefs + avoid field. */
const DietScreen = () => {
  const c = onboardingCopy.diet;
  const flow = useFlowStep("diet");
  const diet = useOnboardingStore((s) => s.diet);
  const foodsToAvoid = useOnboardingStore((s) => s.foodsToAvoid);
  const toggleDiet = useOnboardingStore((s) => s.toggleDiet);
  const setFoodsToAvoid = useOnboardingStore((s) => s.setFoodsToAvoid);

  return (
    <OnboardingShell
      topInset={false}
      footer={
        <Button
          label={c.continue}
          disabled={diet.length === 0}
          onPress={() => flow.next()}
        />
      }
    >
      <QuizEyebrow label={c.eyebrow} />
      <Text style={sx("font-headline text-headline-md text-on-surface")}>
        {c.title}
      </Text>
      <Text style={sx("mt-space-sm font-body text-body-sm text-on-surface-variant")}>
        {c.sub}
      </Text>
      <QuizEnter index={1}>
      <View style={sx("mt-space-lg flex-row flex-wrap gap-space-sm")}>
        {c.options.map((opt) => (
          <Chip
            key={opt.id}
            label={opt.label}
            selected={diet.includes(opt.id)}
            showCheck
            onPress={() => {
              haptics.select();
              toggleDiet(opt.id);
            }}
          />
        ))}
      </View>
      </QuizEnter>
      <Text
        style={sx("mt-space-xl font-label text-label-md text-on-surface-variant")}
      >
        {c.avoid}
      </Text>
      <TextInput
        accessibilityLabel={c.avoid}
        placeholder={c.avoidPlaceholder}
        placeholderTextColor={color.outline}
        value={foodsToAvoid}
        onChangeText={setFoodsToAvoid}
        style={sx(
          "mt-space-sm min-h-touch rounded-DEFAULT bg-surface-container-high px-space-md font-body text-body-lg text-on-surface",
        )}
      />
    </OnboardingShell>
  );
};

export default DietScreen;
