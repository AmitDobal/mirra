/**
 * Strength Tier copy (s58 map, s59 muscle sheet, s60 ladder, You teaser). Visual-first r4
 * (spec §4.8): numbers and badges carry the meaning, explanations sit behind `(i)`.
 * Honest lines only: no percentile claims.
 */
import type { MuscleGroupId, MuscleId } from "@mirra/contracts";

import type { VisualCopy } from "./visual-budget";

export const GROUP_LABEL: Record<MuscleGroupId, string> = {
  chest: "Chest",
  back: "Back",
  shoulders: "Shoulders",
  arms: "Arms",
  legs: "Legs",
  core: "Core",
};

/** s58 grid order (row-major, 2 columns). */
export const GROUP_ORDER: readonly MuscleGroupId[] = ["chest", "back", "shoulders", "arms", "legs", "core"];

/** Mirrors contracts `MUSCLE_GROUP_OF` (type-checked; runtime contracts stay out of the bundle). */
export const GROUP_MUSCLES = {
  chest: ["chest"],
  back: ["lats", "upper_back", "traps", "lower_back"],
  shoulders: ["front_delts", "side_delts", "rear_delts"],
  arms: ["biceps", "triceps", "forearms"],
  legs: ["quads", "glutes", "hamstrings", "adductors", "calves"],
  core: ["abs", "obliques"],
} as const satisfies Record<MuscleGroupId, readonly MuscleId[]>;

export const strengthCopy = {
  /** s58 map. */
  headerTitle: "Strength",
  ladderA11y: "All tiers",
  overallEyebrow: "Overall",
  /** "62% → Silver I". */
  toNext: (pct: number, nextLabel: string) => `${pct}% → ${nextLabel}`,
  topTier: "Top tier",
  lockedTitle: "Locked",
  /** "3/8 lifts", "4/5 groups". */
  lockedLifts: (ranked: number, needed: number) => `${ranked}/${needed} lifts`,
  lockedGroups: (groups: number, needed: number) => `${groups}/${needed} groups`,
  lockedInfo: (rankedNeeded: number, groupsNeeded: number) =>
    `Rank ${rankedNeeded} lifts across ${groupsNeeded} muscle groups to unlock.`,
  emptyTitle: "Log a lift to get ranked",
  emptySub: "Your first workout ranks you",
  bodyweightTitle: "Add your weight",
  bodyweightInfo: "Tiers compare you with lifters of your bodyweight.",
  bodyweightCta: "Add",
  unranked: "Not ranked yet",
  /** Grid tile without a tier: the action in words, never a dash (audit P-04). */
  unrankedTile: "Log a lift",
  startWorkout: "Start workout",
  /** Ladder top card. */
  yourTier: "Your tier",
  ladderEmpty: "Log a lift to get ranked",
  divisions: "Each tier has 3 steps: III, then II, then I.",
  loading: "Loading your strength",
  errorTitle: "Couldn't load",
  retry: "Try again",

  /** s59 sheet. */
  progressTo: (label: string) => `To ${label}`,
  nextEyebrow: "Next",
  liftsTitle: "Lifts",
  best: (set: string) => `best ${set}`,
  unrankedMuscle: "Log a lift to rank it.",
  footnote: "Rest never lowers a tier.",

  /** s60 ladder. */
  ladderHeader: "Tiers",
  ladderLine: "Ranked from your working sets.",
  ladderInfo: "Compared with lifters of your sex and bodyweight. III is entry, I is top.",
  ladderYou: (division: string | null) => (division ? `You · ${division}` : "You"),

  /** You tab teaser. */
  teaserEyebrow: "Strength tier",
  teaserLocked: (progress: string) => `${progress} to unlock`,
  teaserLine: "Every muscle ranked Iron → Legendary",
  teaserEmpty: "See your strength",
  teaserStart: "Log a lift",
} as const;

/** The anatomy toggle labels (owned by `features/anatomy`, counted here because they are on screen). */
const TOGGLE = ["Front", "Back"];

/**
 * s58 worst case on the first 844 pt screen (no bodyweight: title + CTA). Tier labels
 * ("Silver II") are badge captions, counted like numbers (not counted). The `(i)` sheet is behind a tap.
 */
export const STRENGTH_MAP_COPY: VisualCopy = [
  strengthCopy.headerTitle,
  strengthCopy.overallEyebrow,
  strengthCopy.bodyweightTitle,
  strengthCopy.bodyweightCta,
  ...TOGGLE,
  ...GROUP_ORDER.map((g) => GROUP_LABEL[g]),
  strengthCopy.startWorkout,
];

/** s59 worst case: unranked muscle with lifts listed. Muscle and exercise names are content. */
export const MUSCLE_DETAIL_COPY: VisualCopy = [
  strengthCopy.unranked,
  strengthCopy.unrankedMuscle,
  strengthCopy.liftsTitle,
  strengthCopy.best(""),
  strengthCopy.footnote,
];

/** s60: one line + the `You` pill. Tier names and division numerals are badge captions. */
export const TIER_LADDER_COPY: VisualCopy = [
  strengthCopy.ladderHeader,
  strengthCopy.yourTier,
  strengthCopy.divisions,
  strengthCopy.ladderYou(null),
];
