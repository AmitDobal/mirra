/**
 * Counted copy of the live workout (s63) and workout complete (s64) screens, registered
 * against `VISUAL_BUDGET` in `visual-budget.test.ts`. Numbers, units and user content
 * (exercise names, the day title) are not counted.
 */
export const RPE_WORDS: Readonly<Record<number, string>> = {
  1: "Rest",
  2: "Easy",
  3: "Easy",
  4: "Light",
  5: "Medium",
  6: "Medium",
  7: "Hard",
  8: "Very hard",
  9: "Near max",
  10: "Max",
};

export const RPE_INFO = "1 is easy. 10 means nothing left in the tank.";

/** Worst case on screen at once (per-hand load label, a rest word, three icon actions). */
export const LIVE_COPY = ["Log set 2", "REST", "KG PER HAND", "REPS", "Swap", "Skip", "Finish", "8–12 reps"] as const;

/** Worst case: tier-up on, an RPE 8 label, both chips. */
export const COMPLETE_COPY = [
  "done",
  "Time",
  "Volume",
  "Moves",
  "Tier up",
  "How hard?",
  "Very hard",
  "recovery",
  "Done",
] as const;
