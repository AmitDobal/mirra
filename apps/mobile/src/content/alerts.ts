import type { VisualCopy } from "./visual-budget";

/**
 * Alerts inbox (s69) copy, visual-first r4 §4.16 (AMI-212). Short on purpose: P8.
 * Alert titles and bodies come from the server (capped there: title ≤5 words, body ≤10).
 */
export const ALERTS = {
  title: "Alerts",
  newChip: (n: string) => `${n} new`,
  back: "Back",
  markAll: "Mark all read",
  softAsk: "Turn on alerts",
  enable: "Enable",
  notNow: "Not now",
  dismissA11y: "Dismiss alerts prompt",
  /** The old footer sentence, behind the soft ask `(i)`. */
  softAskInfo: "Alerts stay inside Mirra. Phone push comes later.",
  softAskInfoA11y: "About alerts",
  filters: {
    all: "All",
    unread: "Unread",
    workouts: "Workouts",
    coach: "Coach",
    nutrition: "Food",
  },
  filterA11y: (label: string) => `Show ${label}`,
  groups: { today: "Today", earlier: "Earlier" },
  loadOlder: "Load older",
  loadingOlder: "Loading…",
  unreadA11y: "Unread",
  /** Empty and error lines: ≤6 words plus one action (rule 4, Volt empty state §6). */
  emptyNone: "No alerts yet.",
  emptyUnread: "You're all caught up.",
  emptyFilter: "Nothing here.",
  showAll: "Show all",
  failed: "Couldn't load alerts.",
  retry: "Retry",
  reminders: {
    streak: "Streak reminders",
    workout: "Workout reminders",
  },
} as const;

/** Representative s69 rows (the export's sample), counted so the budget reflects a real inbox. */
export const ALERTS_SAMPLE: VisualCopy = [
  "Streak at risk",
  "Log any session to keep 12.",
  "Start",
  "Squat hit Silver",
  "New tier from Tuesday's sets.",
  "28 g protein left",
  "A shake closes it.",
  "Log",
  "Week rebuilt",
  "Thursday and Friday moved.",
];

/** s69 first screen, counted: chrome + soft ask + filters + groups + sample rows. */
export const ALERTS_COPY: VisualCopy = [
  ALERTS.title,
  ALERTS.newChip("3"),
  ALERTS.softAsk,
  ALERTS.enable,
  ...Object.values(ALERTS.filters),
  ALERTS.groups.today,
  ALERTS.groups.earlier,
  ...ALERTS_SAMPLE,
];
