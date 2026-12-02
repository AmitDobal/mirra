import type { CurrentPlan, PlanDay } from "@/lib/api/types";

export type RebuildMetrics = {
  readonly sets: number;
  /** after sets / before sets, 0–100+; null when there is no before plan. */
  readonly volumeMatchPct: number | null;
  readonly kcal: number | null;
  readonly kcalDelta: number | null;
  /** Shortest gap between two remaining sessions, in hours; null with < 2 sessions. */
  readonly recoveryHours: number | null;
};

const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;

/** Weekday of a `YYYY-MM-DD` calendar date (timezone-free). */
export const weekdayOf = (iso: string): string => {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return "";
  return WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] ?? "";
};

const dayNumber = (iso: string): number => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1) / 86_400_000;
};

const titleOf = (d: PlanDay | undefined): string =>
  d?.workout?.title ?? (d?.label && d.label !== "rest" ? d.label : "Rest day");
const slotKey = (d: PlanDay | undefined): string =>
  d?.workout ? `w:${d.workout.title}:${d.workout.durationMin}` : "rest";

/**
 * Remaining days of the week from `today` (device calendar). Falls back to the first
 * days when the whole plan is in the past or future so the screen is never empty.
 */
export const windowDays = (plan: CurrentPlan | null, today: string, limit = 4): readonly PlanDay[] => {
  if (!plan) return [];
  const upcoming = plan.days.filter((d) => d.date >= today);
  return (upcoming.length > 0 ? upcoming : plan.days).slice(0, limit);
};

const totalSets = (plan: CurrentPlan): number =>
  plan.days.reduce(
    (sum, d) => sum + (d.workout?.exercises.reduce((s, e) => s + e.targetSets, 0) ?? 0),
    0,
  );

const kcalOf = (plan: CurrentPlan | null): number | null => {
  const v = plan?.summary?.kcalTarget;
  return typeof v === "number" ? v : null;
};

export const rebuildMetrics = (
  after: CurrentPlan | null,
  before: CurrentPlan | null,
  today: string,
): RebuildMetrics => {
  const sets = after ? totalSets(after) : 0;
  const beforeSets = before ? totalSets(before) : 0;
  const kcal = kcalOf(after);
  const beforeKcal = kcalOf(before);
  const lifts = (after?.days ?? []).filter((d) => d.workout && d.date >= today).map((d) => dayNumber(d.date));
  let gap: number | null = null;
  for (let i = 1; i < lifts.length; i++) {
    const g = (lifts[i]! - lifts[i - 1]!) * 24;
    gap = gap == null ? g : Math.min(gap, g);
  }
  return {
    sets,
    volumeMatchPct: before && beforeSets > 0 ? Math.round((sets / beforeSets) * 100) : null,
    kcal,
    kcalDelta: kcal != null && beforeKcal != null ? kcal - beforeKcal : null,
    recoveryHours: gap,
  };
};

// ── s66 v3: week strips, moved count, photo rows, tiles ───────────────────────────────

/** One dot of the s66 week strip. */
export type DotKind = "done" | "moved" | "rest" | "session" | "free";

export type StripDay = {
  readonly date: string;
  /** 0 = Monday … 6 = Sunday. */
  readonly index: number;
  readonly old: DotKind;
  readonly next: DotKind;
  readonly isToday: boolean;
};

const isoOf = (dayNum: number): string => new Date(dayNum * 86_400_000).toISOString().slice(0, 10);

/** Monday → Sunday dates of the week holding `today` (calendar math, timezone-free). */
export const weekDates = (today: string): readonly string[] => {
  const n = dayNumber(today);
  const monday = n - ((new Date(n * 86_400_000).getUTCDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, i) => isoOf(monday + i));
};

/**
 * s66 strips. Old row: past lift = done, a lift that moved away = moved (✕), else free.
 * New row: past lift = done, upcoming lift = session, a lift turned rest = rest (moon).
 */
export const weekStrip = (
  before: CurrentPlan | null,
  after: CurrentPlan | null,
  today: string,
): readonly StripDay[] =>
  weekDates(today).map((date, index) => {
    const b = before?.days.find((d) => d.date === date);
    const a = after?.days.find((d) => d.date === date);
    const past = date < today;
    const changed = before != null && a != null && slotKey(b) !== slotKey(a);
    const old: DotKind = b?.workout ? (past ? "done" : changed ? "moved" : "free") : "free";
    const now = a ?? b;
    const next: DotKind = past
      ? now?.workout
        ? "done"
        : "free"
      : a?.workout
        ? "session"
        : changed && b?.workout
          ? "rest"
          : "free";
    return { date, index, old, next, isToday: date === today };
  });

/** Upcoming dates whose slot changed (the hero's `2 days moved`). */
export const movedCount = (after: CurrentPlan | null, before: CurrentPlan | null, today: string): number =>
  !after || !before
    ? 0
    : after.days.filter((d) => d.date >= today && slotKey(before.days.find((b) => b.date === d.date)) !== slotKey(d))
        .length;

/** s66 photo row: `Thu • Push Day`, minutes, `Moved` chip. Rest rows only when they changed. */
export type ScheduleRow = {
  readonly date: string;
  /** "Thu". */
  readonly day: string;
  readonly title: string;
  readonly minutes: number | null;
  readonly rest: boolean;
  readonly moved: boolean;
};

const shortDay = (iso: string): string => {
  const w = weekdayOf(iso);
  return w ? `${w.charAt(0)}${w.slice(1).toLowerCase()}` : "";
};

/** Rows of `plan` from today on, compared with `other` for the `Moved` chip. */
export const scheduleRows = (
  plan: CurrentPlan | null,
  other: CurrentPlan | null,
  today: string,
  limit = 7,
): readonly ScheduleRow[] =>
  windowDays(plan, today, limit).flatMap((d) => {
    const moved = other != null && slotKey(other.days.find((o) => o.date === d.date)) !== slotKey(d);
    if (!d.workout && !moved) return [];
    return [
      {
        date: d.date,
        day: shortDay(d.date),
        title: d.workout ? titleOf(d) : "",
        minutes: d.workout?.durationMin ?? null,
        rest: !d.workout,
        moved,
      },
    ];
  });

export type RebuildTiles = {
  readonly volumePct: number;
  readonly kcal: number | null;
  /** Bar = after kcal vs before kcal (100 when equal or unknown). */
  readonly kcalPct: number;
  readonly recoveryHours: number | null;
  /** Bar = gap vs a 48 h full recovery. */
  readonly recoveryPct: number;
};

const RECOVERY_FULL_H = 48;

export const rebuildTiles = (m: RebuildMetrics): RebuildTiles => {
  const beforeKcal = m.kcal != null && m.kcalDelta != null ? m.kcal - m.kcalDelta : null;
  return {
    volumePct: m.volumeMatchPct ?? 100,
    kcal: m.kcal,
    kcalPct: m.kcal != null && beforeKcal ? Math.min(100, Math.round((m.kcal / beforeKcal) * 100)) : 100,
    recoveryHours: m.recoveryHours,
    recoveryPct: m.recoveryHours != null ? Math.min(100, Math.round((m.recoveryHours / RECOVERY_FULL_H) * 100)) : 0,
  };
};
