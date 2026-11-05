import { Text, View } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import {
  OnboardingShell,
  QuizEyebrow,
  SelectRow,
  useOnboardingStore,
} from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { QuizEnter } from "@/features/onboarding/components/QuizEnter";
import { Button } from "@/ui";
import { sx } from "@/theme/sx";

/** S04 — Training experience. */
const ExperienceScreen = () => {
  const c = onboardingCopy.experience;
  const flow = useFlowStep("experience");
  const experience = useOnboardingStore((s) => s.experience);
  const setExperience = useOnboardingStore((s) => s.setExperience);

  const handleContinue = () => {
    if (!experience) return;
    flow.next();
  };

  return (
    <OnboardingShell
      topInset={false}
      footer={
        <Button
          label={c.continue}
          disabled={!experience}
          onPress={handleContinue}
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
      <View style={sx("mt-space-lg gap-space-sm")}>
        {c.options.map((opt, i) => (
          <QuizEnter key={opt.id} index={i + 1}>
            <SelectRow
              label={opt.label}
              hint={opt.hint}
              selected={experience === opt.id}
              onPress={() => setExperience(opt.id)}
            />
          </QuizEnter>
        ))}
      </View>
    </OnboardingShell>
  );
};

export default ExperienceScreen;
