/**
 * Give-back renderers R0..R5 (stubs, AMI-194). Real numbers from the answers; minimal visuals.
 * AMI-195 owns rhythm / burn / target / look (own files), AMI-196 owns week / fuel.
 */
import { useShallow } from "zustand/react/shallow";

import { useOnboardingStore } from "../../store";
import { ReflectScreen } from "../ReflectScreen";
import { DayDots } from "./DayDots";
import { fuelView, weekView } from "./reflect-model";

export { BurnReflect } from "./burn";
export { LookReflect } from "./look";
export { RhythmReflect } from "./rhythm";
export { TargetReflect } from "./target";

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
