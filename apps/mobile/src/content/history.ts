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
  /** r6 hub (spec r6-discoverability §5): one place for workouts, meals, weight and check-ins. */
  allHistory: "All history",
  filters: { workouts: "Workouts", meals: "Meals", weight: "Weight", checkIns: "Check-ins" },
  /** Kit `EmptyState`, Volt `rest`: one line, one button. */
  empty: {
    workouts: { line: "No workouts yet", cta: "Start workout" },
    meals: { line: "No meals yet", cta: "Log a meal" },
    weight: { line: "No weigh-ins yet", cta: "Log weight" },
    checkIns: { line: "No check-ins yet", cta: "Check in" },
  },
  totalSets: "Total sets",
  done: "Done",
  strengthMap: "Strength map",
  more: "Show more",
  hubError: "Couldn't load history",
  retry: "Try again",
  checkIn: {
    verdict: {
      lighter: "Lighter day",
      short: "Shorter day",
      keep: "Plan stays",
      rest: "Rest day",
      done: "Plan stays",
      partial: "Shorter day",
      skipped: "Rest day",
      soreness: "Lighter day",
      low_sleep: "Lighter day",
      travel: "Rest day",
    } as Record<string, string>,
    verdictFallback: "Checked in",
    status: {
      done: "Felt good",
      partial: "Short on time",
      skipped: "Skipped",
      soreness: "Sore",
      low_sleep: "Slept badly",
      travel: "Travelling",
    } as Record<string, string>,
    sleep: { poor: "Slept badly", ok: "Slept OK", great: "Slept well" } as Record<string, string>,
    energy: (n: number) => (n <= 2 ? "Low energy" : n >= 4 ? "High energy" : "Steady energy"),
  },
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
