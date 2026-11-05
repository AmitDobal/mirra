/**
 * Give-back renderers R0..R5 (stubs, AMI-194). Real numbers from the answers; minimal visuals.
 * AMI-195 owns rhythm / burn / target / look, AMI-196 owns week / fuel (split into files then).
 */
import { useShallow } from "zustand/react/shallow";

import { useOnboardingStore } from "../../store";
import { useGoalPreview } from "../../use-goal-preview";
import { ReflectScreen } from "../ReflectScreen";
import { DayDots } from "./DayDots";
import { burnView, fuelView, lookView, rhythmView, targetView, weekView } from "./reflect-model";

export const RhythmReflect = () => {
  const trainingDays = useOnboardingStore((s) => s.trainingDays);
  return (
    <ReflectScreen id="rhythm" view={rhythmView({ trainingDays })}>
      <DayDots days={trainingDays} />
    </ReflectScreen>
  );
};

export const BurnReflect = () => {
  const a = useOnboardingStore(
    useShallow((s) => ({ sex: s.sex, age: s.age, heightCm: s.heightCm, weightKg: s.weightKg })),
  );
  return <ReflectScreen id="burn" view={burnView(a)} />;
};

export const TargetReflect = () => {
  const { source, projection } = useGoalPreview();
  return <ReflectScreen id="target" view={targetView(source, projection)} top={0.18} />;
};

export const LookReflect = () => {
  const focusAreas = useOnboardingStore((s) => s.focusAreas);
  return <ReflectScreen id="look" view={lookView({ focusAreas })} top={0.14} />;
};

export const WeekReflect = () => {
  const a = useOnboardingStore(useShallow((s) => ({ trainingDays: s.trainingDays, sessionMinutes: s.sessionMinutes })));
  return (
    <ReflectScreen id="week" view={weekView(a)}>
      <DayDots days={a.trainingDays} />
    </ReflectScreen>
  );
};

export const FuelReflect = () => {
  const a = useOnboardingStore(useShallow((s) => ({ diet: s.diet, foodsToAvoid: s.foodsToAvoid })));
  return <ReflectScreen id="fuel" view={fuelView(a)} />;
};
