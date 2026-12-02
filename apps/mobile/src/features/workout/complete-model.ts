/**
 * s64 Workout complete: the numbers, chips and RPE scale tones. Pure: node tests import it.
 */
import type { PlanDay } from "@/lib/api";

import { toDisplayLoad, type LoadUnit } from "./load-units";
import { formatVolume, type LoggedSets } from "./workout-volume";

/** `{Day} done`; a session without a plan title reads `Workout done`. */
export const doneTitle = (workoutTitle: string | null | undefined): string => {
  const t = (workoutTitle ?? "").trim();
  return !t || /^no workout/i.test(t) ? "Workout done" : `${t} done`;
};

/** Exercises with at least one logged set (finish early / skipped moves do not count). */
export const movesDone = (logged: LoggedSets): number =>
  new Set(Object.keys(logged).map((k) => k.slice(0, k.lastIndexOf("#")))).size;

const withCommas = (n: number): string => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/** Volume tile: `4,250` up to 9,999 (s64), then `12.3k` so the third-width tile never wraps. */
export const volumeText = (kg: number, unit: LoadUnit): string => {
  const v = Math.round(unit === "kg" ? kg : toDisplayLoad(kg, unit));
  return v < 10_000 ? withCommas(Math.max(0, v)) : formatVolume(kg, unit);
};

/** Recovery chip hours from the RPE (no RPE yet = light). */
export const recoveryHours = (rpe: number | null | undefined): number =>
  rpe != null && rpe >= 8 ? 48 : rpe != null && rpe >= 5 ? 36 : 24;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/** `2026-12-04` → `Fri` (calendar date, no timezone drift); null when unparsable. */
export const weekdayOf = (date: string): string | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return Number.isNaN(d.getTime()) ? null : WEEKDAYS[d.getUTCDay()]!;
};

/** Next-session chip `Pull · Fri`: the first later day with a workout; null = no chip. */
export const nextSessionChip = (days: readonly PlanDay[], dayIndex: number): string | null => {
  const next = days.find((d, i) => i > dayIndex && d.workout?.title);
  const title = next?.workout?.title?.replace(/\s+day$/i, "").trim();
  if (!next || !title) return null;
  const wd = weekdayOf(next.date);
  return wd ? `${title} · ${wd}` : title;
};

export type RpeTone = "selected" | "off" | "lime50" | "lime60" | "lime80" | "lime";

/** One of 10 RPE segments: lime ramps up to the pick, the pick is lavender, the rest dark. */
export const rpeTone = (n: number, rpe: number | null | undefined): RpeTone => {
  if (rpe == null || n > rpe) return "off";
  if (n === rpe) return "selected";
  if (n <= 3) return "lime50";
  if (n === 4) return "lime60";
  if (n === 5) return "lime80";
  return "lime";
};
