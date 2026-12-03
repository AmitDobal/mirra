/**
 * Pure view models for s58 / s59 / s60 + the You teaser. No React, no fetch:
 * API responses in, display strings + tier places out (unit-tested).
 */
import type {
  BestSet,
  MuscleGroupId,
  MuscleId,
  MuscleStrengthResponse,
  StrengthOverviewResponse,
  StrengthUnits,
  TierStanding,
} from "@mirra/contracts";

import { GROUP_LABEL, GROUP_MUSCLES, GROUP_ORDER, strengthCopy } from "../../content/strength";
import { DIVISIONS, labelOfStep, MAX_STEP, TIER_IDS, type Division, type TierId, type TierPlace } from "../strength-ui/tier-meta";

const DIVISION_OF: Record<1 | 2 | 3, Division> = { 1: "I", 2: "II", 3: "III" };

/** API standing → badge place (division 3 = III). Null = unranked. */
export const placeOf = (standing: TierStanding | null | undefined): TierPlace | null =>
  standing
    ? { tier: standing.tier, division: standing.division === null ? null : DIVISION_OF[standing.division] }
    : null;

type Unlock = StrengthOverviewResponse["unlock"];

/** "3/8" while lifts are short, then "4/5 groups" while groups are short (You teaser). */
export const unlockProgress = (u: Unlock): string =>
  u.ranked < u.rankedNeeded ? `${u.ranked}/${u.rankedNeeded}` : `${u.groups}/${u.groupsNeeded} groups`;

const ratioPct = (n: number, d: number): number => (d > 0 ? Math.min(100, Math.max(0, Math.round((n / d) * 100))) : 0);

/** Unlock ring fill: lifts first, then groups. */
export const unlockPct = (u: Unlock): number =>
  u.ranked < u.rankedNeeded ? ratioPct(u.ranked, u.rankedNeeded) : ratioPct(u.groups, u.groupsNeeded);

export type OverallKind = "ranked" | "locked" | "empty" | "bodyweight";

/** s58 overall card: badge in a ring (`pct` 0..100), title, one lime line, optional `(i)` text. */
export type OverallView = {
  readonly kind: OverallKind;
  readonly place: TierPlace | null;
  readonly title: string;
  readonly line: string | null;
  readonly pct: number;
  readonly info: string | null;
};

export const overallView = (r: StrengthOverviewResponse): OverallView => {
  if (r.needsBodyweight) {
    return { kind: "bodyweight", place: null, title: strengthCopy.bodyweightTitle, line: null, pct: 0, info: strengthCopy.bodyweightInfo };
  }
  const place = placeOf(r.overall);
  if (place && r.overall) {
    const s = r.overall;
    const top = s.step >= MAX_STEP || s.progressToNext === null;
    const pct = top ? 100 : ratioPct(s.progressToNext ?? 0, 1);
    return {
      kind: "ranked",
      place,
      title: s.label,
      line: top ? strengthCopy.topTier : strengthCopy.toNext(pct, labelOfStep(s.step + 1)),
      pct,
      info: null,
    };
  }
  const u = r.unlock;
  if (u.ranked === 0) {
    return { kind: "empty", place: null, title: strengthCopy.emptyTitle, line: strengthCopy.emptySub, pct: 0, info: null };
  }
  return {
    kind: "locked",
    place: null,
    title: strengthCopy.lockedTitle,
    line:
      u.ranked < u.rankedNeeded
        ? strengthCopy.lockedLifts(u.ranked, u.rankedNeeded)
        : strengthCopy.lockedGroups(u.groups, u.groupsNeeded),
    pct: unlockPct(u),
    info: strengthCopy.lockedInfo(u.rankedNeeded, u.groupsNeeded),
  };
};

/** Anatomy art: female art only for a known female profile; male / prefer-not / unknown → male. */
export const anatomySex = (sex: string | null | undefined): "female" | "male" => (sex === "female" ? "female" : "male");

/** Anatomy tier mode input: ranked muscles only (missing = dark). */
export const tierSteps = (r: StrengthOverviewResponse): Partial<Record<MuscleId, number>> => {
  const steps: Partial<Record<MuscleId, number>> = {};
  for (const m of r.muscles) if (m.standing) steps[m.id] = m.standing.step;
  return steps;
};

export type GroupRow = {
  readonly id: MuscleGroupId;
  readonly name: string;
  readonly place: TierPlace | null;
  /** Visible tier label; a dash when unranked (the empty hexagon says it). */
  readonly label: string;
  readonly a11y: string;
};

/** Six tiles in s58 order. Missing groups (partial API data) stay unranked. */
export const groupRows = (r: StrengthOverviewResponse): GroupRow[] =>
  GROUP_ORDER.map((id) => {
    const standing = r.groups.find((g) => g.id === id)?.standing ?? null;
    const name = GROUP_LABEL[id];
    return {
      id,
      name,
      place: placeOf(standing),
      label: standing?.label ?? strengthCopy.unrankedTile,
      a11y: `${name}, ${standing?.label ?? strengthCopy.unranked}`,
    };
  });

/** Of several muscles (one drawn region or one group), the highest ranked; else the first. */
export const pickMuscle = (
  ids: readonly MuscleId[],
  steps: Partial<Record<MuscleId, number>>,
): MuscleId | null => {
  let best: MuscleId | null = null;
  for (const id of ids) {
    const s = steps[id];
    if (s === undefined) continue;
    if (best === null || s > (steps[best] ?? -1)) best = id;
  }
  return best ?? ids[0] ?? null;
};

export const muscleForGroup = (group: MuscleGroupId, steps: Partial<Record<MuscleId, number>>): MuscleId =>
  pickMuscle(GROUP_MUSCLES[group], steps) ?? GROUP_MUSCLES[group][0];

const KG_TO_LB = 2.20462;

/** Logged load in the user's units: "175 lb", "80 kg", "22.5 kg". */
export const formatLoad = (kg: number, units: StrengthUnits): string => {
  if (units === "imperial") return `${Math.round(kg * KG_TO_LB)} lb`;
  const v = Math.round(kg * 2) / 2;
  return `${Number.isInteger(v) ? v.toFixed(0) : v.toFixed(1)} kg`;
};

/** "175 lb × 8"; no added load = "25 reps". */
export const bestSetText = (best: BestSet | null, units: StrengthUnits): string | null => {
  if (!best || best.reps <= 0) return null;
  if (best.weightKg === null || best.weightKg <= 0) return `${best.reps} reps`;
  return `${formatLoad(best.weightKg, units)} × ${best.reps}`;
};

export type ContributorRow = {
  readonly id: string;
  readonly name: string;
  /** "best 95 kg × 8"; null when no set is logged yet. */
  readonly detail: string | null;
  readonly place: TierPlace | null;
};

export type MuscleDetailView = {
  readonly place: TierPlace | null;
  readonly title: string;
  readonly progress: { readonly label: string; readonly pct: number } | null;
  /** Lime NEXT card: "100 kg × 8" + the exercise name. */
  readonly next: { readonly display: string; readonly exercise: string } | null;
  readonly contributors: readonly ContributorRow[];
  /** Unranked muscle: "Log a lift to rank it." */
  readonly note: string | null;
};

/** s59 sheet. */
export const muscleDetailView = (r: MuscleStrengthResponse): MuscleDetailView => {
  const s = r.standing;
  const progress =
    s && s.step < MAX_STEP && s.progressToNext !== null
      ? { label: strengthCopy.progressTo(labelOfStep(s.step + 1)), pct: ratioPct(s.progressToNext, 1) }
      : null;
  return {
    place: placeOf(s),
    title: s?.label ?? strengthCopy.unranked,
    progress,
    next: r.next ? { display: r.next.display, exercise: r.next.exerciseName } : null,
    contributors: r.contributors.map((c) => {
      const best = bestSetText(c.bestSet, r.units);
      return { id: c.exerciseId, name: c.name, detail: best ? strengthCopy.best(best) : null, place: placeOf(c.standing) };
    }),
    note: s ? null : strengthCopy.unrankedMuscle,
  };
};

export type TeaserView = { readonly place: TierPlace | null; readonly title: string; readonly line: string };

/** You tab tile: overall label, `Log a lift` before the first ranked lift, else "3/8 to unlock". */
export const teaserView = (r: StrengthOverviewResponse | null): TeaserView => {
  if (!r) return { place: null, title: strengthCopy.teaserEmpty, line: strengthCopy.teaserLine };
  const place = placeOf(r.overall);
  if (place && r.overall) return { place, title: r.overall.label, line: strengthCopy.teaserLine };
  if (r.needsBodyweight) return { place: null, title: strengthCopy.bodyweightTitle, line: strengthCopy.teaserLine };
  if (r.unlock.ranked === 0) return { place: null, title: strengthCopy.teaserStart, line: strengthCopy.teaserLine };
  return { place: null, title: strengthCopy.teaserLocked(unlockProgress(r.unlock)), line: strengthCopy.teaserLine };
};

/** s60 row state: `ahead` above the user (dimmed), `current` (lime card + You pill), `reached` below. */
export type LadderState = "ahead" | "current" | "reached";

export type LadderRow = {
  readonly tier: TierId;
  readonly state: LadderState;
  /** "You · II" on the current row, else null. */
  readonly pill: string | null;
  /** Track segment under this row: lime from the user's tier down. */
  readonly lime: boolean;
};

/** s60: Legendary first. No overall tier → every row ahead, grey track. */
export const ladderRows = (overall: TierStanding | null | undefined): LadderRow[] => {
  const me = placeOf(overall);
  const mine = me ? TIER_IDS.indexOf(me.tier) : -1;
  return [...TIER_IDS].reverse().map((tier) => {
    const i = TIER_IDS.indexOf(tier);
    const state: LadderState = i === mine ? "current" : i < mine ? "reached" : "ahead";
    return { tier, state, pill: state === "current" ? strengthCopy.ladderYou(me?.division ?? null) : null, lime: state !== "ahead" };
  });
};

/** s60 division legend: III → II → I with 1/2/3 lit pips. */
export const DIVISION_LEGEND: readonly { readonly division: Division; readonly lit: number }[] = DIVISIONS.map(
  (division, i) => ({ division, lit: i + 1 }),
);
