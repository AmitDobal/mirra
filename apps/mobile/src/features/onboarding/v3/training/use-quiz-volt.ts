import { useCallback } from "react";

import { useVoltScene, volt, type VoltState } from "@/features/volt";

import { useOnboardingStore } from "../../store";

/**
 * Volt on a TRAINING / PLAN question (arch v3 §2 storyboard): quiz spot, arrival state,
 * one nudge after 6 s while unanswered. `react` plays a one-shot (cheer on a value, nod on a
 * pick) with the goal flavor. Auto-advance screens cheer through `useAutoAdvance` instead.
 */
export const useQuizVolt = ({ answered, arrive = "idle" }: { answered: boolean; arrive?: VoltState }) => {
  const goal = useOnboardingStore((s) => s.goal);
  useVoltScene({ slot: "quiz", state: arrive, goal, nudge: { answered } });
  return useCallback((state: VoltState = "cheer") => volt.react(state, goal), [goal]);
};
