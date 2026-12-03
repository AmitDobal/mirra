import { CHECKIN, CHECKIN_RESULT, type ResultLineId } from "@/content/checkin";

import type { VoltPose } from "@/ui/volt/volt-poses";

import type { TodayAdjustment } from "./adjust-store";
import type { AdjustMode, CheckInInputs, WorkoutDiff } from "./checkin-logic";

/** Pure view model for s68 (AMI-211). No React Native imports so `tsx --test` can load it. */

/** Pill order on s68: Lighter · Keep plan · 20 min. */
export const MODE_ORDER: readonly AdjustMode[] = ["lighter", "keep", "short"];

/** Which Volt line to say. Rest day (no workout) wins over the mode. */
export const resultLineId = (mode: AdjustMode, diff: WorkoutDiff | null): ResultLineId => {
  if (!diff) return "rest";
  if (mode === "keep" || diff.afterMin === diff.beforeMin) return "keep";
  return mode;
};

/** Volt follows the verdict (spec §7.3): he rests when the day got lighter, stands ready when it stays. */
export const resultPose = (id: ResultLineId): VoltPose => (id === "keep" ? "idle" : "rest");

export const resultLine = (mode: AdjustMode, diff: WorkoutDiff | null): string =>
  CHECKIN_RESULT.line[resultLineId(mode, diff)];

/** Auto-apply chip: the proposal the app picked is live and changes the session. */
export const isAutoApplied = (
  mode: AdjustMode,
  suggested: AdjustMode,
  diff: WorkoutDiff | null,
): boolean => diff != null && mode !== "keep" && mode === suggested && diff.afterMin !== diff.beforeMin;

export type StatusChip = {
  readonly id: "energy" | "sleep" | "sore";
  /** Shown text: a number or ≤2 words. */
  readonly text: string;
  readonly a11y: string;
};

/** Status chips under the Volt row: battery `4/5`, moon `Great`, dot `Legs sore`. */
export const statusChips = (i: CheckInInputs): readonly StatusChip[] => {
  const sleep = CHECKIN.sleepOptions[i.sleep];
  const areas = i.soreness === "none" ? [] : i.areas;
  const oneArea = areas.length === 1 ? CHECKIN.areas[areas[0]!] : null;
  const sore =
    i.soreness === "none" ? CHECKIN_RESULT.fresh : CHECKIN_RESULT.sore(oneArea, i.soreness === "very");
  const soreA11y =
    areas.length > 1 ? `${sore}: ${areas.map((a) => CHECKIN.areas[a]).join(", ")}` : sore;
  return [
    { id: "energy", text: `${i.energy}/5`, a11y: CHECKIN_RESULT.energyA11y(i.energy) },
    { id: "sleep", text: sleep, a11y: CHECKIN_RESULT.sleepA11y(sleep) },
    { id: "sore", text: sore, a11y: soreA11y },
  ];
};

/** Pill label per mode; the short pill shows its real minutes (`20 min`, or less on a short day). */
export const modeLabel = (mode: AdjustMode, shortMin: number): string =>
  mode === "lighter" ? CHECKIN_RESULT.lighter : mode === "keep" ? CHECKIN_RESULT.keep : CHECKIN_RESULT.short(shortMin);

/** Fatigue as shown on s68: true minus sign, `+` for a rise, `0%` for none. */
export const signedPct = (n: number): string => {
  const r = Math.round(n);
  if (r < 0) return `−${-r}%`;
  if (r > 0) return `+${r}%`;
  return "0%";
};

/** Fatigue bar length: size of the change, 0..100. */
export const fatigueBarPct = (fatiguePct: number): number => Math.min(100, Math.abs(Math.round(fatiguePct)));

/**
 * Today overlay for a mode, pinned to the check-in's own `localDate` (not "now"): a pill tapped
 * after midnight still adjusts the day that was checked in, and Today ignores a stale date.
 */
export const adjustmentFor = (
  mode: AdjustMode,
  diff: WorkoutDiff | null,
  localDate: string,
): TodayAdjustment | null => {
  if (mode === "keep" || !diff || diff.afterMin === diff.beforeMin) return null;
  return { date: localDate, mode, beforeMin: diff.beforeMin, afterMin: diff.afterMin };
};
