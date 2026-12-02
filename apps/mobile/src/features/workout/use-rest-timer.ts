import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import {
  IDLE_REST,
  pauseRest,
  restPct,
  restRemaining,
  restWord,
  resumeRest,
  startRest,
  type RestState,
} from "./rest-timer-model";

/** Rest ring state: timestamp based (survives background), freezes on pause, resets per exercise. */
export const useRestTimer = (totalSec: number, paused: boolean, exerciseIndex: number) => {
  const [state, setState] = useState<RestState>(IDLE_REST);
  const [, tick] = useReducer((n: number) => n + 1, 0);
  const wasPaused = useRef(paused);

  useEffect(() => setState(IDLE_REST), [exerciseIndex]);

  useEffect(() => {
    if (paused === wasPaused.current) return;
    wasPaused.current = paused;
    setState((s) => (paused ? pauseRest(s, Date.now(), totalSec) : resumeRest(s, Date.now())));
  }, [paused, totalSec]);

  const running = state.endsAt !== null && !paused;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [running]);

  const start = useCallback(() => setState(startRest(Date.now(), totalSec)), [totalSec]);
  const left = restRemaining(state, Date.now(), totalSec);
  return { left, pct: restPct(left, totalSec), word: restWord(state, left), start };
};
