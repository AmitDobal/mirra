import { CONFIDENCE, SCAN, WARNING } from "@/content/meal-snap";

import { LOW_CONFIDENCE, type Micros, type SnapDraft } from "./snap-model";

/** At or above this the result chip says `Sure`. */
export const SURE_CONFIDENCE = 0.8;
/** Per-meal ceilings that turn the warning chip into `High sodium` / `High sugar` (a flag, not advice). */
export const SODIUM_FLAG_MG = 700;
export const SUGAR_FLAG_G = 25;

export type ConfidenceLevel = { readonly label: string; readonly dots: 1 | 2 | 3; readonly guess: boolean };

/** Offline = the heuristic fallback answered (no vision model). */
export const isOffline = (d: Pick<SnapDraft, "source">): boolean => d.source === "heuristic";

/** 3-dot chip: Sure (≥0.8), Unsure (0.6–0.8), Guess (<0.6 or offline). */
export const confidenceLevel = (d: Pick<SnapDraft, "confidence" | "source">): ConfidenceLevel => {
  if (isOffline(d) || !(d.confidence >= LOW_CONFIDENCE)) return { label: CONFIDENCE.guess, dots: 1, guess: true };
  if (d.confidence >= SURE_CONFIDENCE) return { label: CONFIDENCE.sure, dots: 3, guess: false };
  return { label: CONFIDENCE.unsure, dots: 2, guess: false };
};

/** One line for the Fix sheet when the result is a guess; null when it is not. */
export const fixLine = (
  d: Pick<SnapDraft, "confidence" | "source">,
  lines: { readonly guess: string; readonly offline: string },
): string | null => {
  if (isOffline(d)) return lines.offline;
  return confidenceLevel(d).guess ? lines.guess : null;
};

/** Label of the single warning chip, or null when there is nothing behind it. */
export const warningChip = (warnings: readonly string[], micros: Micros): string | null => {
  if (micros.sodiumMg !== null && micros.sodiumMg >= SODIUM_FLAG_MG) return WARNING.highSodium;
  if (micros.sugarG !== null && micros.sugarG >= SUGAR_FLAG_G) return WARNING.highSugar;
  if (warnings.length > 0) return WARNING.headsUp;
  if (micros.fiberG !== null || micros.sugarG !== null || micros.sodiumMg !== null) return WARNING.nutrients;
  return null;
};

export type MicroRow = { readonly label: string; readonly value: string; readonly flag: boolean };

/** Rows in the warning sheet (fiber / sugar / sodium); `flag` marks the over-ceiling value. */
export const microRows = (m: Micros): readonly MicroRow[] => {
  const rows: MicroRow[] = [];
  if (m.fiberG !== null) rows.push({ label: WARNING.fiber, value: `${m.fiberG} g`, flag: false });
  if (m.sugarG !== null) rows.push({ label: WARNING.sugar, value: `${m.sugarG} g`, flag: m.sugarG >= SUGAR_FLAG_G });
  if (m.sodiumMg !== null) {
    rows.push({ label: WARNING.sodium, value: `${m.sodiumMg} mg`, flag: m.sodiumMg >= SODIUM_FLAG_MG });
  }
  return rows;
};

/** Share of the daily target this meal is (0..999, rounded); null without a target. */
export const dayPct = (kcal: number, targetKcal: number): number | null =>
  targetKcal > 0 ? Math.min(999, Math.max(0, Math.round((kcal / targetKcal) * 100))) : null;

/** Estimate with no energy and nothing itemised: show "No food found", not a 0 kcal result. */
export const isEmptyEstimate = (est: { readonly kcal: number; readonly ingredients?: readonly unknown[] | null }) =>
  !(est.kcal > 0) && (est.ingredients?.length ?? 0) === 0;

/** Scan step shown after `elapsedMs`: walks the 4 statuses once and holds on the last one. */
export const SCAN_STEP_MS = 1400;
export const scanStepAt = (elapsedMs: number): number =>
  Math.min(SCAN.statuses.length - 1, Math.max(0, Math.floor(elapsedMs / SCAN_STEP_MS)));
