import type { HistoryRange } from "@/lib/api";

import { NA, onTarget, type HistoryDay, type HistoryKpis, type MacroAverages } from "./history-model";

/** Headroom above the tallest bar / target so an over-target bar never clips the card. */
const HEADROOM = 1.08;

/**
 * `under` = logged at or under that day's target (lime), `over` = above it (lilac),
 * `gap` = past day with nothing logged (stub), `future` = after today (nothing drawn).
 */
export type BarKind = "under" | "over" | "gap" | "future";

export type ChartBar = {
  readonly date: string;
  readonly kind: BarKind;
  /** 0..1 of the plot height (0 for gap / future). */
  readonly ratio: number;
  readonly tick: string;
};

export type ChartView = {
  readonly bars: readonly ChartBar[];
  /** 0..1 of the plot height, `null` when no target is known. */
  readonly targetRatio: number | null;
};

const weekdayLetter = (iso: string): string =>
  new Date(`${iso}T00:00:00.000Z`).toLocaleDateString("en-US", { weekday: "narrow", timeZone: "UTC" });

/** Day / week: weekday letter (`M`). Month: day number on the 1st and every 5th day, else blank. */
export const barTick = (iso: string, range: HistoryRange, index: number): string => {
  if (range !== "month") return weekdayLetter(iso);
  const day = Number(iso.slice(8, 10));
  return index === 0 || day % 5 === 0 ? String(day) : "";
};

const barKind = (d: HistoryDay, today: string): BarKind => {
  if (d.date > today) return "future";
  if (!d.logged) return "gap";
  return d.kcalTarget !== null && d.kcalIn > d.kcalTarget ? "over" : "under";
};

/** Bars + target line from real logged days. Over-target days scale the plot so nothing clips. */
export const chartView = (
  days: readonly HistoryDay[],
  range: HistoryRange,
  target: number | null,
  today: string,
): ChartView => {
  const max = Math.max(1, target ?? 0, ...days.map((d) => (d.logged ? d.kcalIn : 0))) * HEADROOM;
  return {
    bars: days.map((d, i) => {
      const kind = barKind(d, today);
      const live = kind === "under" || kind === "over";
      return { date: d.date, kind, ratio: live ? d.kcalIn / max : 0, tick: barTick(d.date, range, i) };
    }),
    targetRatio: target ? target / max : null,
  };
};

/** Delta chip next to the average: `−60` / `+40` / `0`; `null` without an average or target. */
export const avgDelta = (kpis: HistoryKpis): string | null => {
  if (kpis.avgDaily === null || kpis.target === null) return null;
  const delta = kpis.avgDaily - kpis.target;
  if (delta === 0) return "0";
  return `${delta > 0 ? "+" : "−"}${Math.abs(delta).toLocaleString("en-US")}`;
};

/** `on` = within ±10% of target, `off` = logged but outside, `none` = not logged. */
export type DotTone = "on" | "off" | "none";

/** Most days that still get one dot each in the `On target` tile (a week); months use a bar. */
export const MAX_DOTS = 7;

/** One dot per elapsed day of a day/week window; `null` for longer windows. */
export const targetDots = (days: readonly HistoryDay[], today: string): readonly DotTone[] | null => {
  if (days.length > MAX_DOTS) return null;
  return days
    .filter((d) => d.date <= today)
    .map((d): DotTone => (!d.logged ? "none" : onTarget(d) ? "on" : "off"));
};

/** `5/7` (on-target days / logged days), or N/A before anything is logged. */
export const onTargetLabel = (kpis: HistoryKpis): string =>
  kpis.daysLogged > 0 ? `${kpis.daysOnTarget}/${kpis.daysLogged}` : NA;

/** 0..100 share of logged days on target (month tile bar). */
export const onTargetPct = (kpis: HistoryKpis): number =>
  kpis.daysLogged > 0 ? Math.round((kpis.daysOnTarget / kpis.daysLogged) * 100) : 0;

export type MacroKey = "protein" | "carbs" | "fat";

export type MacroRowView = {
  readonly key: MacroKey;
  /** `142 / 175 g`, `142 g` without a target, N/A when nothing is logged. */
  readonly value: string;
  /** 0..100 bar fill (capped at 100 when over). */
  readonly pct: number;
};

type Targets = Readonly<Record<MacroKey, number | null>>;

const macroRow = (key: MacroKey, avg: number | null, target: number | null): MacroRowView => {
  if (avg === null) return { key, value: NA, pct: 0 };
  if (!target || target <= 0) return { key, value: `${avg} g`, pct: 0 };
  return { key, value: `${avg} / ${Math.round(target)} g`, pct: Math.min(100, Math.round((avg / target) * 100)) };
};

export const macroRows = (avg: MacroAverages, targets: Targets): readonly MacroRowView[] => [
  macroRow("protein", avg.proteinG, targets.protein),
  macroRow("carbs", avg.carbsG, targets.carbs),
  macroRow("fat", avg.fatG, targets.fat),
];

/** Stable key for the bar-grow animation: replays on a new window or when data first lands. */
export const growKey = (range: HistoryRange, from: string, hasData: boolean): string =>
  `${range}|${from}|${hasData ? 1 : 0}`;

/** Empty-state line for a window with nothing in it (r5 §4.7): `Nothing logged this week`. */
export const emptyLine = (range: HistoryRange): string => `Nothing logged this ${range}`;

export type TileView = { readonly value: number | string; readonly unit: string };

/** r5 tiles never show `N/A` or a lone 0 (copy rule C-6): a dash plus a unit that says why. */
export const onTargetTile = (kpis: HistoryKpis): TileView =>
  kpis.daysLogged > 0
    ? { value: `${kpis.daysOnTarget} of ${kpis.daysLogged}`, unit: "days" }
    : { value: "—", unit: "not logged" };

export const workoutsTile = (kpis: HistoryKpis): TileView =>
  kpis.workoutSessions > 0
    ? { value: kpis.workoutSessions, unit: kpis.workoutSessions === 1 ? "session" : "sessions" }
    : { value: "—", unit: "none yet" };

export const proteinTile = (avg: number | null): TileView =>
  avg === null ? { value: "—", unit: "not logged" } : { value: Math.round(avg), unit: "g a day" };

/** Macro row value without `N/A`: `142 of 175 g`, `142 g`, or `Not logged`. */
export const macroValue = (row: MacroRowView): string =>
  row.value === NA ? "Not logged" : row.value.replace(" / ", " of ");
