import { useEffect, useState } from "react";

import { getWorkoutSummary } from "@/lib/api/history";
import { errorMessage, logger } from "@/lib/logger";

import { monthAnchors, sessionsInRange } from "./progress-model";

/**
 * Completed sessions between two local dates (S56 chip), from the month workout summaries.
 * `null` while loading, offline, on error, or when the span is over 6 months (chip hidden).
 */
export const useSessionsBetween = (range: { readonly from: string; readonly to: string } | null): number | null => {
  const [count, setCount] = useState<number | null>(null);
  const from = range?.from ?? null;
  const to = range?.to ?? null;

  useEffect(() => {
    setCount(null);
    if (!from || !to) return;
    const anchors = monthAnchors(from, to);
    if (!anchors) return;
    let live = true;
    Promise.all(anchors.map((a) => getWorkoutSummary("month", a)))
      .then((months) => {
        if (live) setCount(sessionsInRange(months.flatMap((m) => m.series), from, to));
      })
      .catch((err: unknown) => {
        logger.warn("progress.sessions_between_failed", { message: errorMessage(err) });
      });
    return () => {
      live = false;
    };
  }, [from, to]);

  return count;
};
