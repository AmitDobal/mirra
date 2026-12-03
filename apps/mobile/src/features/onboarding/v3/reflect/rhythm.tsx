import { useOnboardingStore } from "../../store";
import { ReflectScreen } from "../ReflectScreen";
import { DayDots } from "./DayDots";
import { rhythmView } from "./reflect-model";

/** R0: `{n} days` from `scheduleDefault`, with the week's day letters as the echo. */
export const RhythmReflect = () => {
  const trainingDays = useOnboardingStore((s) => s.trainingDays);
  return (
    <ReflectScreen id="rhythm" view={rhythmView({ trainingDays })}>
      <DayDots days={trainingDays} />
    </ReflectScreen>
  );
};
