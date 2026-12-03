import { useMemo } from "react";
import { useWindowDimensions } from "react-native";

import { AnatomyFigure, MUSCLE_IDS, type AnatomyMode } from "@/features/anatomy";

import { anatomySexFor, focusMuscles } from "../../quiz-v2-model";
import { useOnboardingStore } from "../../store";
import { ReflectScreen } from "../ReflectScreen";
import { figureSideFor } from "../you/you-models";
import { lookView } from "./reflect-model";

/** The figure is the picture of this screen; it shrinks first on a short phone (L-12). */
const figureHeight = (windowHeight: number): number => (windowHeight < 700 ? 160 : 210);

/**
 * R3: figure echo of the picked areas (lime) over `Legs · Core · Arms`; nothing picked =
 * every region lavender, "Balanced. Every muscle."
 */
export const LookReflect = () => {
  const { height } = useWindowDimensions();
  const focusAreas = useOnboardingStore((s) => s.focusAreas);
  const sex = useOnboardingStore((s) => s.sex);
  const mode = useMemo<AnatomyMode>(
    () =>
      focusAreas.length
        ? { kind: "focus", muscles: focusMuscles(focusAreas) }
        : { kind: "focus", muscles: MUSCLE_IDS.map((id) => ({ id, role: "secondary" as const })) },
    [focusAreas],
  );
  // Back-only picks (glutes, back) show the back so the echo is visible.
  const side = focusAreas.length && focusAreas.every((a) => figureSideFor(a) === "back") ? "back" : "front";
  return (
    <ReflectScreen
      id="look"
      view={lookView({ focusAreas })}
      bigSize="list"
      figure={<AnatomyFigure sex={anatomySexFor(sex)} side={side} mode={mode} height={figureHeight(height)} />}
    />
  );
};
