import { router } from "expo-router";
import { Text } from "react-native";

import { strengthBaselineCopy as c } from "@/content/onboarding-flow";
import {
  OnboardingShell,
  ProgressHeader,
  QuizEyebrow,
  useOnboardingStore,
} from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { Button } from "@/ui";
import { sx } from "@/theme/sx";

/**
 * S06c — Strength baseline (Get stronger + experience ≥ months). AMI-186 stub: shell,
 * Continue and "Not sure yet" only; lift inputs land in AMI-189.
 */
const StrengthBaselineScreen = () => {
  const flow = useFlowStep("strength-baseline");
  const setStrengthBaseline = useOnboardingStore((s) => s.setStrengthBaseline);

  const handleNotSure = () => {
    setStrengthBaseline(null);
    flow.next();
  };

  return (
    <OnboardingShell
      header={<ProgressHeader step={flow.index} total={flow.total} onBack={() => router.back()} />}
      footer={
        <>
          <Button label={c.continue} onPress={flow.next} />
          <Button label={c.notSure} variant="ghost" onPress={handleNotSure} />
        </>
      }
    >
      <QuizEyebrow label={c.eyebrow} />
      <Text style={sx("font-headline text-headline-md text-on-surface")}>{c.title}</Text>
      <Text style={sx("mt-space-sm font-body text-body-sm text-on-surface-variant")}>{c.sub}</Text>
    </OnboardingShell>
  );
};

export default StrengthBaselineScreen;
