import { useCallback, useEffect, useReducer } from "react";
import { AppState } from "react-native";

import { isResting, restPct, restRemaining, restWord, skipRest, startRest } from "./rest-timer-model";
import { useWorkoutStore } from "./workout-store";

const TICK_MS = 250;

/**
 * Rest ring view of the store's `rest` (timestamps), so a rest keeps counting while the app is in
 * the background or the HUD is closed; the store freezes it on pause. A rest started on the last
 * set of an exercise carries over to the next one (the rest before its first set), and Swap /
 * Skip keep a running rest. `idleSec` is the current exercise's prescription, shown full before
 * the first set.
 */
export const useRestTimer = (idleSec: number) => {
  const rest = useWorkoutStore((s) => s.rest);
  const setRest = useWorkoutStore((s) => s.setRest);
  const [, tick] = useReducer((n: number) => n + 1, 0);

  const now = Date.now();
  const left = restRemaining(rest, now, idleSec);
  // Ticks only while counting down; stops at GO.
  const running = rest.endsAt !== null && left > 0;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(tick, TICK_MS);
    // Back from the background: redraw at once instead of waiting for the next tick.
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") tick();
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [running]);

  /** Start a rest of `sec` (the prescription of the exercise whose set was just logged). */
  const start = useCallback((sec: number) => setRest(() => startRest(Date.now(), sec)), [setRest]);
  const skip = useCallback(() => setRest(skipRest), [setRest]);

  const idle = rest.endsAt === null && rest.frozenSec === null && !rest.skipped;
  return {
    left,
    pct: restPct(left, idle ? idleSec : rest.totalSec),
    word: restWord(rest, left),
    resting: isResting(rest, now),
    start,
    skip,
  };
};
