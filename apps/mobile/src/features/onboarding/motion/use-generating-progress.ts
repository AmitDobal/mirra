import { useEffect, useRef, useState } from "react";

import { usePlanStore } from "@/stores/plan-store";

import {
  keepMonotonic,
  phaseFrom,
  progressFor,
  statusIndex,
  type GenPhase,
  type GenProgress,
} from "./generating-progress";

const TICK_MS = 250;

/**
 * S11b live state: step/percent from this run's plan job (plan-store) + `ready`, and the
 * rotating status line. A job left over from an earlier run is ignored.
 */
export const useGeneratingProgress = (ready: boolean, lineCount: number) => {
  const initialJobId = useRef(usePlanStore.getState().jobId);
  const jobId = usePlanStore((s) => s.jobId);
  const jobStatus = usePlanStore((s) => s.job?.status ?? null);
  const ownStatus = jobId !== null && jobId !== initialJobId.current ? jobStatus : null;
  const phase: GenPhase = phaseFrom(ownStatus, ready);

  const startedAt = useRef(Date.now());
  const phaseAt = useRef({ phase, at: Date.now() });
  if (phaseAt.current.phase !== phase) phaseAt.current = { phase, at: Date.now() };

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (phase === "ready") return;
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, [phase]);

  const last = useRef<GenProgress>({ step: 1, percent: 0 });
  const next = progressFor(phase, Math.max(now, phaseAt.current.at) - phaseAt.current.at);
  last.current = keepMonotonic(last.current, next);

  return {
    phase,
    progress: last.current,
    lineIndex: statusIndex(now - startedAt.current, lineCount),
  };
};
