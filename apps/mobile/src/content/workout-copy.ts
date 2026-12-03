/**
 * Copy of the live workout (s63) and workout complete (s64) screens. `LIVE_COPY` and
 * `COMPLETE_COPY` are the worst case on screen at once and are registered against
 * `VISUAL_BUDGET` in `visual-budget.test.ts`. Numbers, units and plan content (exercise
 * names, the day title) are not counted.
 */
export const LIVE = {
  logSet: (n: number) => `Log set ${n}`,
  updateSet: (n: number) => `Update set ${n}`,
  resume: "Resume to log",
  reps: "REPS",
  setN: (n: number) => `Set ${n}`,
  repRange: (targetReps: string) => `${targetReps} reps`,
  swap: "Swap",
  skip: "Skip",
  finish: "Finish",
} as const;

export const COMPLETE = {
  moves: "MOVES",
  tierUp: "Tier up",
  howHard: "How hard?",
  tapOne: "Tap one",
  easy: "Easy",
  max: "Max",
  recovery: (hours: number) => `${hours}h recovery`,
  done: "Done",
} as const;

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

/** Behind the RPE `(i)` (not on the first screen). */
export const RPE_INFO = "1 is easy. 10 means nothing left in the tank.";

/** Worst case on screen at once: paused CTA, per-hand load label, a rest word, three actions. */
export const LIVE_COPY = [
  LIVE.resume,
  "REST",
  "KG PER HAND",
  LIVE.reps,
  LIVE.swap,
  LIVE.skip,
  LIVE.finish,
  LIVE.repRange("8–12"),
  LIVE.setN(1),
] as const;

/** Worst case: no plan title, tier-up on, a two-word RPE label, both chips. */
export const COMPLETE_COPY = [
  "Workout done",
  "MIN",
  "KG",
  COMPLETE.moves,
  COMPLETE.tierUp,
  COMPLETE.howHard,
  COMPLETE.easy,
  COMPLETE.max,
  RPE_WORDS[8]!,
  COMPLETE.recovery(36),
  COMPLETE.done,
] as const;
