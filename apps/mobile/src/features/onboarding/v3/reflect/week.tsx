import { useShallow } from "zustand/react/shallow";

import { useOnboardingStore } from "../../store";
import { ReflectScreen } from "../ReflectScreen";
import { weekView } from "../training/training-model";
import { DayDots } from "./DayDots";

/** R4 week: "180 min a week" · "4 workouts, 45 min each." + the week's day letters. */
export const WeekReflect = () => {
  const a = useOnboardingStore(useShallow((s) => ({ trainingDays: s.trainingDays, sessionMinutes: s.sessionMinutes })));
  const v = weekView(a);
  return (
    <ReflectScreen id="week" view={{ big: `${v.minutes}`, line: v.line }} unit={v.unit}>
      <DayDots days={a.trainingDays} />
    </ReflectScreen>
  );
};
