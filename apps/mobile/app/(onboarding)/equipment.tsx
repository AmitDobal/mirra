import { MapPin } from "lucide-react-native";
import { Text, View } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import {
  OnboardingShell,
  QuizEyebrow,
  QuizHint,
  useOnboardingStore,
} from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { haptics } from "@/lib/haptics";
import { QuizEnter } from "@/features/onboarding/components/QuizEnter";
import { color } from "@/theme/tokens";
import { Button, Chip } from "@/ui";
import { sx } from "@/theme/sx";

/** S07 — Multi-select equipment. */
const EquipmentScreen = () => {
  const c = onboardingCopy.equipment;
  const flow = useFlowStep("equipment");
  const equipment = useOnboardingStore((s) => s.equipment);
  const toggleEquipment = useOnboardingStore((s) => s.toggleEquipment);

  return (
    <OnboardingShell
      topInset={false}
      footer={
        <Button
          label={c.continue}
          disabled={equipment.length === 0}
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
            selected={equipment.includes(opt.id)}
            showCheck
            onPress={() => {
              haptics.select();
              toggleEquipment(opt.id);
            }}
          />
        ))}
      </View>
      </QuizEnter>
      <QuizHint
        icon={<MapPin size={16} color={color.onSecondaryContainer} />}
        caption={c.hintCaption}
      >
        {c.hint}
      </QuizHint>
    </OnboardingShell>
  );
};

export default EquipmentScreen;
