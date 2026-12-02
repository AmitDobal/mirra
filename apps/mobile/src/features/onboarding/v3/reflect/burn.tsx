import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { useShallow } from "zustand/react/shallow";

import { useVoltScene, volt } from "@/features/volt";

import { useOnboardingStore } from "../../store";
import { ReflectScreen } from "../ReflectScreen";
import { splitUnit } from "../you/you-models";
import { burnView } from "./reflect-model";

/** Volt "thinks" over the math, then cheers when the number lands (arch §2). */
const THINK_MS = 600;

/** R1 (Stitch s05s): resting burn from contracts `bmr()`, rounded to 10; `kcal` set smaller. */
export const BurnReflect = () => {
  const a = useOnboardingStore(
    useShallow((s) => ({ sex: s.sex, age: s.age, heightCm: s.heightCm, weightKg: s.weightKg })),
  );
  useVoltScene({ slot: "center", state: "think" });
  useFocusEffect(
    useCallback(() => {
      const t = setTimeout(() => volt.react("cheer"), THINK_MS);
      return () => clearTimeout(t);
    }, []),
  );
  const view = burnView(a);
  const { value, unit } = splitUnit(view.big);
  return <ReflectScreen id="burn" view={{ big: value, line: view.line }} unit={unit ?? undefined} />;
};
