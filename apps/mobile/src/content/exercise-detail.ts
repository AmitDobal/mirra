import type { VisualCopy } from "./visual-budget";

/** Exercise detail copy (visual-first r4, spec §4.10, Stitch s62). Short on purpose: P8. */
export const EXERCISE_DETAIL = {
  back: "Back",
  loading: "Loading exercise",
  notFound: "Exercise not found",
  sets: "Sets",
  reps: "Reps",
  rest: "Rest",
  /** Load column label when the user's best set fills it (library mode). */
  best: "Best",
  /** Load column label for a bodyweight lift with no target load. */
  load: "Load",
  bodyweight: "BW",
  musclesWorked: "Muscles worked",
  /** No strength standard exists for this lift. */
  unranked: "No rank yet",
  /** A standard exists but the user has not logged a set (copy rule C-4). */
  logToRank: "Log a lift to get ranked",
  topTier: "Top tier",
  tierLabel: "Your tier",
  tierInfoLabel: "About your tier",
  /** Behind the tier `(i)`: replaces the old two-sentence unranked body. */
  unrankedInfo: "No strength standard for this lift yet.",
  noSetInfo: "Log a working set to get your tier.",
  howTo: "How to",
  cueLabel: "Coach cue",
  swap: "Swap",
  startLift: "Start lift",
  addToSession: "Add to session",
} as const;

/**
 * Worst case on the first 844 pt screen, counted by the visual budget test. The lift name and
 * step cards are catalog content (steps sit below the fold); `(i)` sheets are behind a tap.
 * Chips and legend chips are data: counted with their longest real labels.
 */
export const EXERCISE_DETAIL_COPY: VisualCopy = [
  EXERCISE_DETAIL.back,
  // Hero chips: muscle, gear, level (longest real labels).
  "Front delts",
  "Medicine ball",
  "Intermediate",
  EXERCISE_DETAIL.sets,
  EXERCISE_DETAIL.reps,
  EXERCISE_DETAIL.best,
  EXERCISE_DETAIL.rest,
  // Anatomy legend (max 3 chips).
  "Front delts",
  "Side delts",
  "Lower back",
  EXERCISE_DETAIL.logToRank,
  EXERCISE_DETAIL.howTo,
  EXERCISE_DETAIL.swap,
  EXERCISE_DETAIL.startLift,
];
