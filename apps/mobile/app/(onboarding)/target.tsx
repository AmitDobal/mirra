import { useMemo } from "react";
import { Image, StyleSheet } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { targetCopy } from "@/content/onboarding-flow";
import { OnboardingShell, useOnboardingImagery, useOnboardingStore } from "@/features/onboarding";
import { QuizEnter } from "@/features/onboarding/components/QuizEnter";
import { QuizTitle } from "@/features/onboarding/components/QuizTitle";
import { TargetWeightCard } from "@/features/onboarding/components/TargetWeightCard";
import { TARGET_DIRECTION, targetRange } from "@/features/onboarding/flow/flow-defaults";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { buildTargetPaceView } from "@/features/onboarding/goal-preview";
import { goalClipFor, LB_PER_KG, targetLayout } from "@/features/onboarding/quiz-v2-model";
import { goalToday, useGoalSource } from "@/features/onboarding/use-goal-preview";
import { MOTION_CLIPS } from "@/motion/clips.generated";
import { color, radius, space } from "@/theme/tokens";
import { Button } from "@/ui";

/** S06b — Goal weight by direction (down / up / hold); hold hides pace and Skip. */
const TargetScreen = () => {
  const c = onboardingCopy.target;
  const flow = useFlowStep("target");
  const imagery = useOnboardingImagery();
  const goalWeightKg = useOnboardingStore((s) => s.goalWeightKg);
  const weightKg = useOnboardingStore((s) => s.weightKg);
  const heightCm = useOnboardingStore((s) => s.heightCm);
  const pace = useOnboardingStore((s) => s.pace);
  const weightUnit = useOnboardingStore((s) => s.weightUnit);
  const setGoalWeightKg = useOnboardingStore((s) => s.setGoalWeightKg);
  const setPace = useOnboardingStore((s) => s.setPace);

  const direction = TARGET_DIRECTION[flow.ctx.goal] ?? "hold";
  const copy = targetCopy[direction];
  const layout = targetLayout(direction, imagery.mode, flow.ctx.ageBand);
  const range = targetRange(direction, weightKg, heightCm);
  const kg = goalWeightKg ?? range.initial;
  const source = useGoalSource();
  // Live engine numbers for the displayed goal weight (AMI-180); pace changes re-run it.
  const paceView = useMemo(() => buildTargetPaceView(source, kg, goalToday()), [source, kg]);
  const display = weightUnit === "kg" ? `${Math.round(kg)}` : `${Math.round(kg * LB_PER_KG)}`;

  const handleStep = (dir: 1 | -1) =>
    setGoalWeightKg(Math.min(range.max, Math.max(range.min, Math.round(kg) + dir)));
  const handleContinue = () => {
    // The stepper shows a value even after "Skip" (null); Continue commits what is shown.
    if (goalWeightKg === null) setGoalWeightKg(kg);
    flow.next();
  };
  const handleSkip = () => {
    setGoalWeightKg(null);
    flow.next();
  };

  const hero =
    layout.hero === "photo" ? imagery.targetAthlete : MOTION_CLIPS[goalClipFor(flow.ctx.goal)].poster;

  return (
    <OnboardingShell
      topInset={false}
      footer={
        <>
          <Button label={c.continue} onPress={handleContinue} />
          {layout.showSkip ? <Button label={c.skip} variant="ghost" onPress={handleSkip} /> : null}
        </>
      }
    >
      <QuizTitle eyebrow={c.eyebrow} title={copy.title} sub={copy.sub} />
      <QuizEnter index={1}>
        <Image
          source={hero}
          accessibilityLabel={layout.hero === "photo" ? c.imageLabel : undefined}
          accessibilityElementsHidden={layout.hero !== "photo"}
          style={styles.hero}
          resizeMode="cover"
        />
      </QuizEnter>
      <QuizEnter index={2}>
        <TargetWeightCard
          direction={direction}
          display={display}
          unit={weightUnit}
          view={paceView}
          pace={pace}
          showPace={layout.showPace}
          showAggressive={layout.showAggressive}
          onStep={handleStep}
          onPace={setPace}
        />
      </QuizEnter>
    </OnboardingShell>
  );
};

const styles = StyleSheet.create({
  hero: {
    width: "100%",
    height: 140,
    marginTop: space.md,
    borderRadius: radius.DEFAULT,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
});

export default TargetScreen;
