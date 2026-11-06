import { useMemo } from "react";

import { AnatomyFigure, MUSCLE_IDS, type AnatomyMode } from "@/features/anatomy";
import { useVoltScene } from "@/features/volt";

import { anatomySexFor, focusMuscles } from "../../quiz-v2-model";
import { useOnboardingStore } from "../../store";
import { ReflectScreen } from "../ReflectScreen";
import { figureSideFor } from "../you/you-models";
import { lookView } from "./reflect-model";

const TOP = 0.14;
const FIGURE_H = 210;

/**
 * R3 (Stitch s06s): figure echo of the picked areas (lime) over `Legs · Core · Arms`;
 * nothing picked = every region lavender, "Balanced. Every muscle."
 */
export const LookReflect = () => {
  const focusAreas = useOnboardingStore((s) => s.focusAreas);
  const sex = useOnboardingStore((s) => s.sex);
  useVoltScene({ slot: "center", state: "cheer", centerTop: TOP });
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
      top={TOP}
      bigSize="headline"
      figure={<AnatomyFigure sex={anatomySexFor(sex)} side={side} mode={mode} height={FIGURE_H} />}
    />
  );
};
