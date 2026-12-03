import { useShallow } from "zustand/react/shallow";

import { useOnboardingStore } from "../../store";
import { ReflectScreen } from "../ReflectScreen";
import { splitUnit } from "../you/you-models";
import { burnView } from "./reflect-model";

/**
 * R1: resting burn from contracts `bmr()`, rounded to 10; `kcal` set smaller. Volt thinks
 * over the math, then cheers when the number lands.
 */
export const BurnReflect = () => {
  const a = useOnboardingStore(
    useShallow((s) => ({ sex: s.sex, age: s.age, heightCm: s.heightCm, weightKg: s.weightKg })),
  );
  const view = burnView(a);
  const { value, unit } = splitUnit(view.big);
  return <ReflectScreen id="burn" think view={{ big: value, line: view.line }} unit={unit ?? undefined} />;
};
