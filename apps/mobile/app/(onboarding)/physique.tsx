import { Activity, Dumbbell, Shield, Sparkles, Zap, type LucideIcon } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { physiqueLabels } from "@/content/onboarding-flow";
import { OnboardingShell, useOnboardingStore } from "@/features/onboarding";
import { ChoiceCardRow } from "@/features/onboarding/components/ChoiceCardRow";
import { FocusAreaPicker } from "@/features/onboarding/components/FocusAreaPicker";
import { QuizEnter } from "@/features/onboarding/components/QuizEnter";
import { QuizTitle } from "@/features/onboarding/components/QuizTitle";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { focusAreaOrder, physiqueOrder } from "@/features/onboarding/flow/variants";
import type { PhysiqueId } from "@/features/onboarding/types";
import { space } from "@/theme/tokens";
import { Button } from "@/ui";

const ICONS: Record<PhysiqueId, LucideIcon> = {
  lean_cut: Zap,
  athletic: Activity,
  muscular: Dumbbell,
  toned: Sparkles,
  strong: Shield,
};

/** S06d — Physique (order + labels by sex / goal) and up to 3 focus areas with anatomy preview. */
const PhysiqueScreen = () => {
  const c = onboardingCopy.physique;
  const flow = useFlowStep("physique");
  const physiqueTarget = useOnboardingStore((s) => s.physiqueTarget);
  const focusAreas = useOnboardingStore((s) => s.focusAreas);
  const setPhysiqueTarget = useOnboardingStore((s) => s.setPhysiqueTarget);
  const toggleFocusArea = useOnboardingStore((s) => s.toggleFocusArea);
  const setFocusAreas = useOnboardingStore((s) => s.setFocusAreas);

  const variant = (flow.variant ?? "neutral") as keyof typeof physiqueLabels;
  const labels = physiqueLabels[variant];
  const hints = Object.fromEntries(c.options.map((o) => [o.id, o.hint])) as Record<PhysiqueId, string>;
  const order = physiqueOrder(flow.ctx);

  const handleSkip = () => {
    setPhysiqueTarget(null);
    setFocusAreas([]);
    flow.next();
  };

  return (
    <OnboardingShell
      topInset={false}
      footer={
        <>
          <Button
            label={c.continue}
            disabled={!physiqueTarget && focusAreas.length === 0}
            onPress={() => flow.next()}
          />
          <Button label={c.skip} variant="ghost" onPress={handleSkip} />
        </>
      }
    >
      <QuizTitle eyebrow={c.eyebrow} title={c.title} sub={c.sub} />
      <View accessibilityRole="radiogroup" style={styles.options}>
        {order.map((id, i) => (
          <QuizEnter key={id} index={i + 1}>
            <ChoiceCardRow
              label={labels[id]}
              hint={hints[id]}
              Icon={ICONS[id]}
              selected={physiqueTarget === id}
              onPress={() => setPhysiqueTarget(id)}
            />
          </QuizEnter>
        ))}
      </View>
      <FocusAreaPicker
        sex={flow.ctx.sex}
        order={focusAreaOrder(flow.ctx.sex)}
        selected={focusAreas}
        onToggle={toggleFocusArea}
      />
    </OnboardingShell>
  );
};

const styles = StyleSheet.create({
  options: { marginTop: space.md, gap: space.sm },
});

export default PhysiqueScreen;
