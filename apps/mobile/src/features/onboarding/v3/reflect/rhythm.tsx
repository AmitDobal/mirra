import { useVoltScene } from "@/features/volt";

import { useOnboardingStore } from "../../store";
import { ReflectScreen } from "../ReflectScreen";
import { DayDots } from "./DayDots";
import { rhythmView } from "./reflect-model";

/** R0 (Stitch s05r): `{n} days` from `scheduleDefault`, day dots echo; Volt cheers in the centre. */
export const RhythmReflect = () => {
  const trainingDays = useOnboardingStore((s) => s.trainingDays);
  useVoltScene({ slot: "center", state: "cheer" });
  return (
    <ReflectScreen id="rhythm" view={rhythmView({ trainingDays })}>
      <DayDots days={trainingDays} />
    </ReflectScreen>
  );
};
