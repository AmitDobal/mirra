import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";

import type { VoltGoal, VoltState } from "./volt-machine";
import { type VoltSlot, useVoltStore } from "./volt-store";

/** Nudge after this long without an answer (arch §4.2). */
export const NUDGE_AFTER_MS = 6000;

type SceneInput = {
  readonly slot: VoltSlot;
  /** State on arrival (default idle). */
  readonly state?: VoltState;
  readonly goal?: VoltGoal | null;
  /** Centre spot top fraction for this screen. */
  readonly centerTop?: number | null;
  /** Unanswered question screens: nudge once after 6 s with no answer. */
  readonly nudge?: { readonly answered: boolean };
};

/**
 * Screen hook for the persistent Volt: on focus sets the slot and arrival state; runs the
 * 6 s nudge once per screen visit; cancels timers and eye overrides on blur.
 */
export const useVoltScene = ({ slot, state = "idle", goal = null, centerTop = null, nudge }: SceneInput) => {
  const answered = nudge?.answered ?? true;
  const answeredRef = useRef(answered);
  answeredRef.current = answered;
  const wantsNudge = nudge !== undefined;

  useFocusEffect(
    useCallback(() => {
      const store = useVoltStore.getState();
      store.setSlot(slot, centerTop);
      store.lookAt(null);
      store.react(state, goal);
      if (!wantsNudge) return undefined;
      // Once per visit; answering first (or leaving) cancels it.
      const id = setTimeout(() => {
        if (!answeredRef.current) useVoltStore.getState().react("nudge");
      }, NUDGE_AFTER_MS);
      return () => {
        clearTimeout(id);
        useVoltStore.getState().lookAt(null);
      };
    }, [slot, state, goal, centerTop, wantsNudge]),
  );
};
