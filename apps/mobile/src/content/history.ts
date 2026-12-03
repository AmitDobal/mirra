import type { VisualCopy } from "./visual-budget";

/** Nutrition history copy (visual-first r4, spec §4.5, Stitch s54). Short on purpose: P8. */
export const HISTORY = {
  title: "History",
  ranges: { day: "Day", week: "Week", month: "Month" },
  avgDay: "Avg per day",
  workoutsChip: "Workouts",
  onTarget: "On target",
  workouts: "Workouts",
  protein: "Protein",
  carbs: "Carbs",
  fat: "Fat",
  gAvg: "g a day",
  meals: "Meals",
  all: "See all",
  offline: "Offline",
  /** Behind the chart `(i)`: replaces the old 3-item legend. */
  info: "Lime bars are at or under target. Lilac bars are over.",
  emptyChart: "Nothing logged yet",
  emptyMeals: "No meals yet",
  snapOne: "Log a meal",
  loadError: "Couldn't load. Pull to retry.",
} as const;

/**
 * Worst case on the first 844 pt screen (offline + empty chart), counted by the visual budget
 * test. Numbers, units, dates and meal names are not counted; the `(i)` sheet is behind a tap.
 */
export const HISTORY_COPY: VisualCopy = [
  HISTORY.title,
  HISTORY.ranges.day,
  HISTORY.ranges.week,
  HISTORY.ranges.month,
  HISTORY.offline,
  HISTORY.avgDay,
  HISTORY.workoutsChip,
  HISTORY.emptyChart,
  HISTORY.onTarget,
  HISTORY.workouts,
  HISTORY.protein,
  HISTORY.gAvg,
  HISTORY.protein,
  HISTORY.carbs,
  HISTORY.fat,
  HISTORY.meals,
  HISTORY.all,
];
