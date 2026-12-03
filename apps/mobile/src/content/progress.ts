import { goalCopy } from "./goal";
import type { VisualCopy } from "./visual-budget";

/** Progress tab + Compare copy (visual-first r4, spec §4.6, Stitch s55/s56). Short on purpose: P8. */
export const PROGRESS = {
  title: "Progress",
  addPhoto: "Add a photo",
  compare: "Compare",
  weight: "Weight",
  log: "Log",
  checkIns: "Photos",
  history: "History",
  historySub: "Workouts, meals, weight, check-ins",
  emptyPhotos: "No photos yet",
  /** Chip on a baseline photo with no known date (onboarding selfie). */
  start: "Start",
  private: "Private",
  logWeight: "Log weight",
  weightChange: "Weight change",
  firstWeight: "Log your first weight",
  firstWeightSub: "Your plan uses your latest weight",
  oneWeight: "Log again to see your change",
  savedOffline: "Saved on this phone. Syncs when online.",
  added: "Photo added",
} as const;

export const COMPARE = {
  title: "Compare",
  share: "Share",
  back: "Back",
  needTwo: "Add two photos",
  days: (n: number) => `${n} ${n === 1 ? "day" : "days"}`,
  sameDay: "Same day",
  sessions: (n: number) => `${n} ${n === 1 ? "session" : "sessions"}`,
  shareMessage: (from: string, to: string) => `Mirra progress · ${from} vs ${to}`,
  shareFailed: "Could not open share sheet.",
  dragHint: "Drag to compare",
} as const;

/** What the first Progress screen shows, counted by the visual budget test. */
export const PROGRESS_COPY: VisualCopy = [
  PROGRESS.title,
  PROGRESS.compare,
  PROGRESS.weight,
  PROGRESS.log,
  goalCopy.v3.tileTitle,
  goalCopy.screen.status.on_track,
  PROGRESS.checkIns,
  PROGRESS.history,
  PROGRESS.historySub,
];

export const COMPARE_COPY: VisualCopy = [
  COMPARE.title,
  COMPARE.days(35),
  COMPARE.sessions(12),
  COMPARE.share,
];
