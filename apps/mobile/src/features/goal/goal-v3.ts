/**
 * S57 Goal v3 + S55/S70 compact goal tile (AMI-206): number-first pieces derived from the
 * `GET /v1/goal` body and the S44 view model. Pure (no RN) → `node --test`.
 */
import type { GoalResponse } from "@mirra/contracts";

import { goalCopy } from "../../content/goal";
import { dateRange, shortDate, weightNumber, type WeightUnit } from "./goal-format";
import type { GoalMilestoneRow, GoalView, MilestoneMarker } from "./goal-view";

const c = goalCopy.v3;

/** Share of the way from start to goal, 0..100, direction-aware; `null` without the numbers. */
export const progressPct = (start: number | null, now: number | null, target: number | null): number | null => {
  if (start === null || now === null || target === null) return null;
  const total = target - start;
  if (Math.abs(total) < 0.05) return 100;
  const frac = (now - start) / total;
  return Math.round(Math.max(0, Math.min(1, frac)) * 100);
};

const targetOf = (body: GoalResponse | null): number | null =>
  body?.plan ? (body.plan.targetEffectiveKg ?? body.plan.targetWeightKg) : null;

const targetText = (body: GoalResponse | null, unit: WeightUnit): string | null => {
  const t = targetOf(body);
  return t === null ? null : `${weightNumber(t, unit)} ${unit}`;
};

/** Whole days from today to the expected date (local calendar days); never below 0. */
export const daysLeft = (expectedIso: string | null | undefined, now: Date = new Date()): number | null => {
  if (!expectedIso) return null;
  const [y, m, d] = expectedIso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  const to = Date.UTC(y, m - 1, d);
  const from = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((to - from) / 86_400_000));
};

export type GoalHeroV3 = {
  readonly chip: string;
  readonly title: string;
  readonly sub: string | null;
  /** Ring fill 0..100; `null` = no ring (no goal weight). */
  readonly pct: number | null;
  /** Days to the expected date; `null` when there is no date. */
  readonly days: number | null;
};

export const goalHeroV3 = (body: GoalResponse | null, view: GoalView, now: Date = new Date()): GoalHeroV3 => {
  const plan = body?.plan ?? null;
  const goalName = plan ? (goalCopy.screen.goal[plan.primaryGoal] ?? plan.primaryGoal) : "";
  if (!plan || view.layout !== "eta") {
    return { chip: goalName, title: view.headline, sub: view.sub, pct: null, days: null };
  }
  const target = targetText(body, view.unit);
  const { expected, optimistic, conservative } = body!.band;
  return {
    chip: target ? c.goalChip(target) : goalName,
    title: expected ? shortDate(expected) : goalCopy.screen.noDate,
    sub: expected ? dateRange(optimistic ?? expected, conservative ?? expected) : null,
    pct: progressPct(plan.startWeightKg, body!.trendKg, targetOf(body)),
    days: daysLeft(expected, now),
  };
};

export type StatTileV3 = { readonly label: string; readonly number: string; readonly unit: WeightUnit; readonly lime: boolean };

/** Start / Now / To go as big numbers with a small unit (only when the ETA stats exist). */
export const statTilesV3 = (body: GoalResponse | null, view: GoalView): StatTileV3[] | null => {
  const start = body?.plan?.startWeightKg ?? null;
  const now = body?.trendKg ?? null;
  const toGo = body?.toGoKg ?? null;
  if (!view.stats || start === null || now === null || toGo === null) return null;
  const s = goalCopy.screen.stats;
  const u = view.unit;
  return [
    { label: s.start, number: weightNumber(start, u), unit: u, lime: false },
    { label: s.now, number: weightNumber(now, u), unit: u, lime: true },
    { label: s.toGo, number: weightNumber(Math.abs(toGo), u), unit: u, lime: false },
  ];
};

export type BadgeV3 = {
  readonly id: string;
  readonly title: string;
  readonly date: string | null;
  readonly marker: MilestoneMarker;
};

const SHORT_WEIGHT = /^[−+-]?\d[\d.,]*\s?(kg|lb)$/;

/** Badge title: the weight when the row names one ("Halfway · 78.5 kg" → "78.5 kg"), else the title. */
export const badgeTitle = (row: GoalMilestoneRow, target: string | null): string => {
  if (row.marker === "goal" && target) return target;
  if (row.detail && SHORT_WEIGHT.test(row.detail.trim())) return row.detail.trim();
  return row.title;
};

export const badgesV3 = (body: GoalResponse | null, view: GoalView): BadgeV3[] => {
  const target = targetText(body, view.unit);
  return view.milestones.map((m) => ({ id: m.id, title: badgeTitle(m, target), date: m.date, marker: m.marker }));
};

export type RingV3 = { readonly label: string; readonly value: string; readonly pct: number; readonly tone: "lime" | "lilac" };

const pctOf = (a: number, b: number) => (b > 0 ? Math.round(Math.min(1, a / b) * 100) : 0);

/** Sessions / Check-ins / Fuel rings from the 28-day counts (falls back to ratios on old bodies). */
export const ringsV3 = (a: GoalResponse["adherence"] | null | undefined): RingV3[] => {
  if (!a) return [];
  const k = a.counts;
  const out: RingV3[] = [];
  if (k) {
    if (k.training.planned > 0) {
      out.push({ label: c.rings.sessions, value: `${k.training.done}/${k.training.planned}`, pct: pctOf(k.training.done, k.training.planned), tone: "lime" });
    }
    if (k.checkIn.of > 0) {
      out.push({ label: c.rings.checkIns, value: `${k.checkIn.days}/${k.checkIn.of}`, pct: pctOf(k.checkIn.days, k.checkIn.of), tone: "lilac" });
    }
    if (k.fuel && k.fuel.logged > 0) {
      out.push({ label: c.rings.fuel, value: `${k.fuel.onTarget}/${k.fuel.logged}`, pct: pctOf(k.fuel.onTarget, k.fuel.logged), tone: "lime" });
    }
    return out;
  }
  const ratio = (label: string, r: number | null, tone: RingV3["tone"]): RingV3[] => {
    if (r === null) return [];
    const pct = Math.round(Math.max(0, Math.min(1, r)) * 100);
    return [{ label, value: `${pct}%`, pct, tone }];
  };
  return [...ratio(c.rings.sessions, a.training, "lime"), ...ratio(c.rings.checkIns, a.checkIn, "lilac"), ...ratio(c.rings.fuel, a.fuel, "lime")];
};

/** `(i)` sheet on the chart: calibrating / safety notices first, then what the lines mean. */
export const chartInfoText = (view: GoalView): string => [...view.notices, c.chartInfo].join(" ");

export type GoalCompact = {
  /** "75 kg · Feb 18" (s70 row) or the headline when there is no date. */
  readonly line: string;
  /** Tile number: "Feb 18", else `null`. */
  readonly date: string | null;
};

export const goalCompact = (body: GoalResponse | null, view: GoalView): GoalCompact => {
  const expected = view.layout === "eta" ? (body?.band.expected ?? null) : null;
  const date = expected ? shortDate(expected) : null;
  const target = view.layout === "eta" ? targetText(body, view.unit) : null;
  const line = [target, date].filter(Boolean).join(" · ");
  return { line: line || view.headline, date };
};
