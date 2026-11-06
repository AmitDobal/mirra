/**
 * Pure geometry for `GoalChart` (arch §7). No RN / SVG imports → `node --test`.
 * Input series are weekly kg points from `start` (engine `GoalChart`); labels convert
 * to the display unit. Shared by S43 (onboarding), S44 (full) and S45/S46 (spark).
 */
import { goalEngine } from "@mirra/contracts";

import { monthCaps, weightNumber, type WeightUnit } from "../goal-format";

export type GoalChartVariant = "full" | "onboarding" | "spark";

/** Same shape as the engine / API `GoalChart` (kg, weekly from `start`). */
export type GoalChartData = {
  readonly start: string;
  readonly unit: WeightUnit;
  readonly targetKg: number | null;
  readonly planned: readonly number[];
  readonly optimistic: readonly number[];
  readonly conservative: readonly number[];
  readonly actual: readonly { readonly date: string; readonly kg: number; readonly trendKg: number }[];
  readonly todayIndex: number;
};

export type ChartModelInput = {
  readonly data: GoalChartData;
  readonly width: number;
  readonly height: number;
  readonly variant: GoalChartVariant;
  /** Fractional week where the expected line meets the target (ETA). `null` = full series. */
  readonly etaWeeks?: number | null;
  /** Pre-formatted label builders (copy lives in `content/goal.ts`). */
  readonly todayLabel?: (w: string) => string;
  readonly goalLabel?: (w: string) => string;
  /** S44 caps label on top of the today hairline ("TODAY"); full variant only. */
  readonly todayCaps?: string;
};

export type Pt = { readonly x: number; readonly y: number };
export type AxisLabel = { readonly x: number; readonly y: number; readonly text: string };

export type GoalChartModel = {
  readonly width: number;
  readonly height: number;
  readonly band: string | null;
  readonly expected: string | null;
  readonly expectedEnd: Pt | null;
  /** Last point of the expected line (ETA or series end) and its length, for draw-on (AMI-191). */
  readonly expectedLast: Pt | null;
  readonly expectedLength: number;
  readonly trend: string | null;
  readonly dots: readonly Pt[];
  readonly target: { readonly y: number; readonly x1: number; readonly x2: number; readonly label: AxisLabel | null } | null;
  /** Label sits above the dot on a cut, beside it on a gain (the line climbs through "above"). */
  readonly todayDot: (Pt & { readonly label: AxisLabel | null }) | null;
  readonly todayLine: number | null;
  /** S44: caps label above the today hairline. */
  readonly todayCaps: AxisLabel | null;
  /** S44: lime dot where the trend meets the today hairline. */
  readonly trendEnd: Pt | null;
  readonly yLabels: readonly AxisLabel[];
  readonly xLabels: readonly AxisLabel[];
};

/** Layout constants (Stitch S43: 326 × 150 viewBox, plot 20…115). */
export const CHART_PAD = {
  labeled: { left: 36, right: 8, top: 22, bottom: 30 },
  spark: { left: 4, right: 4, top: 4, bottom: 4 },
} as const;
/** Min px between month label centers (11 pt caps, ~25 pt wide + air). */
export const MONTH_GAP = 30;
/** Rough glyph width for 12 pt Space Grotesk labels (no text measuring in SVG). */
export const GLYPH_W = 6.6;
/** Half the width of an 11 pt caps month label ("APR" ~25 pt): keeps it inside the right edge. */
export const MONTH_HALF_W = 13;

const r1 = (n: number) => Math.round(n * 10) / 10;

const pathOf = (pts: readonly Pt[], close = false): string | null => {
  if (pts.length === 0) return null;
  const d = pts.map((p, i) => `${i === 0 ? "M" : "L"}${r1(p.x)} ${r1(p.y)}`).join(" ");
  return close ? `${d} Z` : d;
};

/** Value at fractional index (linear), clamped to the series ends. */
export const sampleSeries = (s: readonly number[], t: number): number | null => {
  if (s.length === 0) return null;
  if (t <= 0) return s[0]!;
  if (t >= s.length - 1) return s[s.length - 1]!;
  const i = Math.floor(t);
  const f = t - i;
  return s[i]! + (s[i + 1]! - s[i]!) * f;
};

/** Mid-month labels (Stitch S43 spacing) between week 0 and `lastWeek`, thinned to `MONTH_GAP`. */
export const monthLabels = (
  start: string,
  lastWeek: number,
  xOf: (week: number) => number,
  y: number,
  /** Keeps the first label clear of the y-axis column. */
  minX = 0,
  /** Chart width: a centered label never runs past it (iOS #78 "APR" clip). */
  maxX = Number.POSITIVE_INFINITY,
): AxisLabel[] => {
  const startDay = goalEngine.dayNumber(start);
  const endDay = startDay + Math.round(lastWeek * 7);
  const raw: AxisLabel[] = [];
  let [year, month] = start.split("-").map(Number) as [number, number];
  for (;;) {
    // The 15th, or the start date when the series begins after mid-month.
    const mid = Math.max(goalEngine.dayNumber(`${year}-${String(month).padStart(2, "0")}-15`), startDay);
    if (mid > endDay) break;
    const x = Math.max(xOf((mid - startDay) / 7), raw.length ? 0 : minX);
    raw.push({ x: Math.min(x, maxX - MONTH_HALF_W), y, text: monthCaps(month) });
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  // A start label crowding the next month (start after mid-month) drops alone, not every other month.
  if (raw.length > 2 && raw[1]!.x - raw[0]!.x < MONTH_GAP) raw.shift();
  if (raw.length <= 1) return raw;
  // Smallest even step (every 1, 2, 3… months) whose every gap clears MONTH_GAP.
  const fits = (s: number) => raw.every((l, i) => i < s || i % s !== 0 || l.x - raw[i - s]!.x >= MONTH_GAP);
  let step = 1;
  while (step < raw.length && !fits(step)) step += 1;
  return raw.filter((_, i) => i % step === 0);
};

export const buildGoalChartModel = (input: ChartModelInput): GoalChartModel => {
  const { data, variant } = input;
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const basePad = variant === "spark" ? CHART_PAD.spark : CHART_PAD.labeled;
  const goalText = variant !== "spark" && data.targetKg !== null && input.goalLabel
    ? input.goalLabel(`${weightNumber(data.targetKg, data.unit)} ${data.unit}`)
    : null;
  // S44 (live): the plot stops before the "Goal 75 kg" label so the ETA dot and band never sit under it.
  const pad = variant === "full" && goalText && data.todayIndex > 0
    ? { ...basePad, right: Math.max(basePad.right, goalText.length * GLYPH_W + 8) }
    : basePad;
  const n = Math.max(data.planned.length, data.optimistic.length, data.conservative.length);
  const lastWeek = Math.max(1, n - 1);
  const actualKgs = data.actual.flatMap((a) => [a.kg, a.trendKg]);
  const all = [...data.planned, ...data.optimistic, ...data.conservative, ...actualKgs];
  if (data.targetKg !== null) all.push(data.targetKg);

  const empty: GoalChartModel = {
    width, height, band: null, expected: null, expectedEnd: null, expectedLast: null, expectedLength: 0, trend: null, dots: [],
    target: null, todayDot: null, todayLine: null, todayCaps: null, trendEnd: null, yLabels: [], xLabels: [],
  };
  if (all.length === 0) return empty;

  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const span = hi - lo || 1;
  const plotW = Math.max(1, width - pad.left - pad.right);
  const plotH = Math.max(1, height - pad.top - pad.bottom);
  const xOf = (week: number) => pad.left + (Math.min(Math.max(week, 0), lastWeek) / lastWeek) * plotW;
  const yOf = (kg: number) => (hi === lo ? pad.top + plotH / 2 : pad.top + ((hi - kg) / span) * plotH);
  const labeled = variant !== "spark";

  const opt = data.optimistic.map((v, i) => ({ x: xOf(i), y: yOf(v) }));
  const cons = data.conservative.map((v, i) => ({ x: xOf(i), y: yOf(v) })).reverse();
  const band = opt.length && cons.length ? pathOf([...opt, ...cons], true) : null;

  // After onboarding (actual weigh-ins + today > 0) the estimate starts at today's trend (S44/S45).
  const lastActual = data.actual[data.actual.length - 1] ?? null;
  const live = data.todayIndex > 0 && lastActual !== null;
  const end = input.etaWeeks != null ? Math.min(input.etaWeeks, lastWeek) : data.planned.length - 1;
  const exp: Pt[] = [];
  if (live && lastActual) {
    exp.push({ x: xOf(data.todayIndex), y: yOf(lastActual.trendKg) });
    if (input.etaWeeks != null && data.targetKg !== null && end > data.todayIndex) {
      exp.push({ x: xOf(end), y: yOf(data.targetKg) });
    } else {
      // No ETA (horizon / hold): follow the middle of the band to the end.
      for (let i = Math.floor(data.todayIndex) + 1; i <= lastWeek; i += 1) {
        const mid = ((data.optimistic[i] ?? 0) + (data.conservative[i] ?? 0)) / 2;
        if (data.optimistic[i] !== undefined && data.conservative[i] !== undefined) exp.push({ x: xOf(i), y: yOf(mid) });
      }
    }
  } else {
    for (let i = 0; i < data.planned.length && i <= end; i += 1) exp.push({ x: xOf(i), y: yOf(data.planned[i]!) });
    if (input.etaWeeks != null && end > Math.floor(end) && data.planned.length) {
      const kg = data.targetKg ?? sampleSeries(data.planned, end)!;
      exp.push({ x: xOf(end), y: yOf(kg) });
    }
  }
  const expectedEnd = input.etaWeeks != null && exp.length > 1 ? exp[exp.length - 1]! : null;
  const expectedLast = exp.length ? exp[exp.length - 1]! : null;
  const expectedLength = exp.reduce((n, p, i) => (i === 0 ? 0 : n + Math.hypot(p.x - exp[i - 1]!.x, p.y - exp[i - 1]!.y)), 0);

  const weekOfDate = (iso: string) => goalEngine.diffDays(iso, data.start) / 7;
  // Weigh-in dots only on S44; the S45/S46 sparkline shows the trend alone.
  // Start day (today = week 0) with a weigh-in: one today marker on the trend start, not two (iOS #80).
  const firstActual = data.actual[0] ?? null;
  const anchorKg = data.todayIndex === 0 && firstActual && weekOfDate(firstActual.date) <= 0 ? firstActual.trendKg : null;
  const dots = variant === "full"
    ? data.actual
        .filter((a) => !(labeled && anchorKg !== null && weekOfDate(a.date) <= 0))
        .map((a) => ({ x: xOf(weekOfDate(a.date)), y: yOf(a.kg) }))
    : [];
  const trend = data.actual.length > 1
    ? pathOf(data.actual.map((a) => ({ x: xOf(weekOfDate(a.date)), y: yOf(a.trendKg) })))
    : null;

  const startKg = data.planned[0] ?? data.actual[0]?.trendKg ?? null;
  const fmt = (kg: number) => weightNumber(kg, data.unit);
  let target: GoalChartModel["target"] = null;
  if (data.targetKg !== null) {
    const ty = yOf(data.targetKg);
    const text = labeled && input.goalLabel ? input.goalLabel(`${fmt(data.targetKg)} ${data.unit}`) : null;
    const labelW = text ? text.length * GLYPH_W : 0;
    const x2 = text ? width - labelW - 4 : width - pad.right;
    target = { y: ty, x1: labeled ? pad.left - 4 : 0, x2, label: text ? { x: width, y: ty + 4, text } : null };
  }

  const todayKg = anchorKg ?? startKg;
  const todayDot = labeled && todayKg !== null && data.todayIndex === 0
    ? {
        x: xOf(0),
        y: yOf(todayKg),
        label: input.todayLabel
          ? data.targetKg !== null && data.targetKg > todayKg
            ? { x: xOf(0) + 10, y: yOf(todayKg) + 4, text: input.todayLabel(`${fmt(todayKg)} ${data.unit}`) }
            : { x: xOf(0), y: Math.max(10, yOf(todayKg) - 10), text: input.todayLabel(`${fmt(todayKg)} ${data.unit}`) }
          : null,
      }
    : null;
  const todayLine = variant !== "onboarding" && data.todayIndex > 0 ? xOf(data.todayIndex) : null;
  const todayCaps = variant === "full" && todayLine !== null && input.todayCaps
    ? { x: todayLine, y: 10, text: input.todayCaps }
    : null;
  const trendEnd = variant === "full" && live && lastActual ? { x: xOf(data.todayIndex), y: yOf(lastActual.trendKg) } : null;

  const yLabels: AxisLabel[] = [];
  if (labeled && startKg !== null) {
    yLabels.push({ x: pad.left - 12, y: yOf(startKg) + 4, text: fmt(startKg) });
    if (data.targetKg !== null && fmt(data.targetKg) !== fmt(startKg)) {
      yLabels.push({ x: pad.left - 12, y: yOf(data.targetKg) + 4, text: fmt(data.targetKg) });
    }
  }
  const xLabels = labeled ? monthLabels(data.start, lastWeek, xOf, height - 5, pad.left + 10, width) : [];

  return {
    width, height, band, expected: pathOf(exp), expectedEnd, expectedLast, expectedLength, trend, dots, target, todayDot, todayLine, todayCaps, trendEnd, yLabels, xLabels,
  };
};

