/**
 * S43c / S43b timeline variants with Volt (AMI-191, arch onboarding-v3-volt §6). Pure:
 * goal + engine projection → which layout, Volt's bubble, the ≤7-word commit line and the
 * rows each layout shows. Weight goals keep the chart (draws in), recomp the hold band,
 * strength and consistency show milestones only.
 */
import type { GoalProjection } from "@mirra/contracts";

import { goalCopy } from "@/content/goal";
import { commitLine, timelineBubble, type TimelineBubbleMode } from "@/content/onboarding-v3/commit";
import { dateRange, shortDate, weightText } from "@/features/goal/goal-format";

import type { TimelineKind } from "./goal-preview";
import { timelineKind } from "./goal-preview";
import { buildTimelineView, type TimelineContext, type TimelineMilestoneRow, type TimelineView } from "./timeline-view";
import type { GoalId } from "./types";

export type TimelineMode = TimelineBubbleMode;
/** `chart` S43c line draws in · `band` S43b recomp hold card · `milestones` S43b rows only. */
export type TimelineLayout = "chart" | "band" | "milestones";

const r = goalCopy.onboarding.rowsV3;
const HABIT_SHARE = 0.75;
const HORIZON_WEEK = 12;

/** Goal + engine kind → S43 mode (one of `TIMELINE_MODES[goal]` for every reachable case). */
export const timelineMode = (goal: GoalId | null, kind: TimelineKind): TimelineMode => {
  if (goal === "consistent") return "consistency";
  if (goal === "performance") return kind === "hold" ? "milestones" : "horizon";
  if (goal === "recomp") return kind === "hold" ? "hold" : "horizon";
  return kind;
};

export const timelineLayout = (mode: TimelineMode): TimelineLayout => {
  if (mode === "eta" || mode === "horizon") return "chart";
  if (mode === "hold") return "band";
  return "milestones";
};

/** Volt's bubble per mode; `eta` leads with the projected date. */
export const timelineBubbleFor = (mode: TimelineMode, p: GoalProjection): string => {
  if (mode === "eta") return p.band.expected ? timelineBubble.eta(shortDate(p.band.expected)) : timelineBubble.horizon;
  return timelineBubble[mode];
};

const addDays = (iso: string, days: number): string => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** Sessions planned in the first `days` days at `perWeek`, and the 75 % "on track" count. */
export const sessionTarget = (perWeek: number, days: number) => {
  const total = Math.max(1, Math.round((days / 7) * Math.max(1, perWeek)));
  return { total, hit: Math.ceil(total * HABIT_SHARE) };
};

const row = (id: string, title: string, detail: string | null, date: string | null, final = false): TimelineMilestoneRow => ({
  id,
  title,
  detail,
  date,
  final,
});

/** S43b strength: strength climbs first (weeks 2–6), first tier, 30-day check. */
export const strengthRows = (startDate: string, perWeek: number): TimelineMilestoneRow[] => {
  const m30 = sessionTarget(perWeek, 30);
  return [
    row("strength_first", r.climbs, r.climbsDetail, dateRange(addDays(startDate, 14), addDays(startDate, 42))),
    row("first_tier", r.tier, r.tierDetail, r.tierWhen),
    row("check30", r.check, r.sessionsOf(m30.hit, m30.total), shortDate(addDays(startDate, 30)), true),
  ];
};

/** S43b consistency: two weeks, 30 days, the ~66-day habit window. */
export const habitRows = (startDate: string, perWeek: number): TimelineMilestoneRow[] => {
  const m14 = sessionTarget(perWeek, 14);
  const m30 = sessionTarget(perWeek, 30);
  return [
    row("habit14", r.twoWeeks, r.sessionsOf(m14.hit, m14.total), shortDate(addDays(startDate, 14))),
    row("habit30", r.thirtyDays, r.sessionsOf(m30.hit, m30.total), shortDate(addDays(startDate, 30))),
    row("habit66", r.habitWindow, r.habitDetail, shortDate(addDays(startDate, 66)), true),
  ];
};

export type TimelineChartEnds = { readonly start: string; readonly end: string | null };

export type TimelineV3 = {
  readonly mode: TimelineMode;
  readonly layout: TimelineLayout;
  readonly bubble: string;
  readonly commitLine: string;
  /** Full AMI-180 view: chart data + band stats (band layout). */
  readonly view: TimelineView;
  /** S43c chart labels: today's weight, and the goal (eta) or 12-week weight (horizon). */
  readonly ends: TimelineChartEnds | null;
  /** Milestone layout rows (empty for chart / band). */
  readonly rows: readonly TimelineMilestoneRow[];
};

const chartEnds = (p: GoalProjection, mode: TimelineMode, unit: TimelineContext["unit"]): TimelineChartEnds | null => {
  if (p.startWeightKg === null) return null;
  const start = weightText(p.startWeightKg, unit);
  if (mode === "eta" && p.targetEffectiveKg !== null) return { start, end: weightText(p.targetEffectiveKg, unit) };
  const planned = p.chart?.planned ?? [];
  const at = planned[Math.min(HORIZON_WEEK, planned.length - 1)];
  return { start, end: at === undefined ? null : `~${weightText(at, unit)}` };
};

export const buildTimelineV3 = (goal: GoalId | null, p: GoalProjection, ctx: TimelineContext): TimelineV3 => {
  const mode = timelineMode(goal, timelineKind(p));
  const layout = timelineLayout(mode);
  const view = buildTimelineView(p, ctx);
  const rows =
    mode === "milestones"
      ? strengthRows(p.startDate, ctx.sessions)
      : mode === "consistency"
        ? habitRows(p.startDate, ctx.sessions)
        : [];
  return {
    mode,
    layout,
    bubble: timelineBubbleFor(mode, p),
    commitLine: commitLine[goal ?? "lose_fat"](ctx.sessions),
    view,
    ends: layout === "chart" ? chartEnds(p, mode, ctx.unit) : null,
    rows,
  };
};
