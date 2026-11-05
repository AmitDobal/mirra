/**
 * `useAutoAdvance(stepId)` (AMI-194, arch v3 §1.2): pick → `haptics.select()` → Volt
 * `cheer` → `flow.next()` after 350 ms. Double taps inside the window are ignored; leaving
 * the screen cancels; with a screen reader on the pick only selects and the screen shows
 * `Next` (`showNext`). Back onto the screen shows the old pick; tapping it advances again.
 */
import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef } from "react";

import { haptics } from "@/lib/haptics";

import { useOnboardingStore } from "../store";
import { voltPort } from "../v3/volt-port";
import { useScreenReader } from "../v3/use-screen-reader";
import { createAutoAdvance, type AutoAdvance } from "./auto-advance";
import type { QuizStepId } from "./flow-table";
import { useFlowStep, type FlowStepHandle } from "./use-flow-step";

export type AutoAdvanceHandle = {
  readonly flow: FlowStepHandle;
  /** Apply the selection, then advance (unless a screen reader is on). */
  readonly pick: (apply: () => void) => void;
  /** Screen reader on (or step not auto): render a `Next` CTA. */
  readonly showNext: boolean;
};

const TIMERS = {
  set: (fn: () => void, ms: number) => setTimeout(fn, ms),
  clear: (h: unknown) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

export const useAutoAdvance = (id: QuizStepId): AutoAdvanceHandle => {
  const flow = useFlowStep(id);
  const screenReader = useScreenReader();
  const flowRef = useRef(flow);
  flowRef.current = flow;

  const ctl = useMemo<AutoAdvance>(
    () =>
      createAutoAdvance({
        onPick: () => {
          haptics.select();
          voltPort().react("cheer", useOnboardingStore.getState().goal);
        },
        onAdvance: () => flowRef.current.next(),
        timers: TIMERS,
      }),
    [],
  );

  useFocusEffect(useCallback(() => () => ctl.cancel(), [ctl]));

  const enabled = flow.auto && !screenReader;
  const pick = useCallback(
    (apply: () => void) => {
      if (ctl.pick(enabled)) apply();
    },
    [ctl, enabled],
  );

  return { flow, pick, showNext: !enabled };
};
