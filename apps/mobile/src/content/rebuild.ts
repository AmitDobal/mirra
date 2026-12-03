import type { VisualCopy } from "./visual-budget";

/** Rebuild copy (Stitch s66, spec visual-first-r4 §4.14). Numbers come from the real plans. */
export const rebuildCopy = {
  title: "Rebuild week",
  close: "Close",
  loading: "Rebuilding your week",
  heroChip: "Week rebuilt",
  moved: (n: number) => (n === 1 ? "1 day moved" : `${n} days moved`),
  noMoves: "Week already fits",
  /** Week strip row label (old row; the new row uses an arrow). */
  oldRow: "Old",
  newRow: "New week",
  /** Day initials Monday first. Dates, so not counted by the word budget. */
  dayInitials: ["M", "T", "W", "T", "F", "S", "S"],
  dayNames: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  dot: {
    done: "done",
    moved: "moved",
    rest: "rest",
    session: "session",
    free: "free",
  },
  /** Copy rule C-4: `Volume` → `Total sets`. */
  volume: "Total sets",
  setsUnit: "sets",
  hoursUnit: "h between",
  kcal: "Kcal",
  recovery: "Recovery",
  hours: (h: number) => `${h}h`,
  sets: (n: number) => `${n} sets`,
  kcalUnit: "kcal",
  gap: "gap",
  segNew: "New",
  segBefore: "Before",
  movedChip: "Moved",
  rest: "Rest",
  minutes: (m: number) => `${m} min`,
  empty: "No plan days yet",
  apply: "Apply",
  applying: "Applying…",
  editDays: "Ask Volt",
  previewFailed: "Could not rebuild",
  applyFailed: "Could not apply. Plan unchanged",
  retry: "Try again",
} as const;

/** What the result screen shows at once (day initials are dates; row titles are plan content). */
export const REBUILD_COPY: VisualCopy = [
  rebuildCopy.title,
  rebuildCopy.heroChip,
  rebuildCopy.moved(2),
  rebuildCopy.oldRow,
  rebuildCopy.volume,
  rebuildCopy.kcal,
  rebuildCopy.recovery,
  rebuildCopy.sets(42),
  rebuildCopy.gap,
  rebuildCopy.hours(36),
  rebuildCopy.segNew,
  rebuildCopy.segBefore,
  rebuildCopy.movedChip,
  rebuildCopy.apply,
  rebuildCopy.editDays,
];
