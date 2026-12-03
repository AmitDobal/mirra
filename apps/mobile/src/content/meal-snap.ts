import type { VisualCopy } from "./visual-budget";

/**
 * Meal scan (s52) + meal result (s53) copy, visual-first r4 §4.4 (AMI-204). Two-word statuses,
 * 1-2 word labels, no engine names. Failure copy lives in `features/fuel/snap/snap-errors.ts`.
 */
export const SCAN = {
  /** One chip, one status at a time; the 4 step pips follow the index. */
  statuses: ["Reading plate…", "Finding food…", "Sizing portions…", "Adding up…"],
  cancel: "Cancel scan",
} as const;

export const CONFIDENCE = { sure: "Sure", unsure: "Unsure", guess: "Estimate" } as const;

export const RESULT = {
  ofDay: "of day",
  protein: "PROTEIN",
  carbs: "CARBS",
  fat: "FAT",
  onPlate: "On the plate",
  add: "Add item",
  fix: "Fix details",
  save: "Save meal",
  saving: "Saving…",
  saveFailed: "Couldn't save. Try again.",
  noItems: "Nothing listed. Add what you ate.",
  close: "Close result",
  retake: "Retake",
  rewrite: "Rewrite",
} as const;

/** One warning chip; the sheet behind it holds the AI warnings + fiber / sugar / sodium. */
export const WARNING = {
  highSodium: "High sodium",
  highSugar: "High sugar",
  headsUp: "Warnings",
  nutrients: "Nutrients",
  fiber: "Fiber",
  sugar: "Sugar",
  sodium: "Sodium",
} as const;

export const DESCRIBE = {
  title: "Describe meal",
  placeholder: "e.g. grilled chicken, jasmine rice, avocado",
  /** Neutral examples (AMI-199: no beef / pork). */
  examples: ["Oats and banana", "Eggs on toast", "Dal and rice"],
  analyze: "Analyze",
  close: "Close",
} as const;

/** Fix sheet: low-confidence / offline cases collapse into one line here. */
export const FIX = {
  title: "Fix details",
  name: "Name",
  kcal: "Kcal",
  meal: "Meal",
  note: "Add a note",
  notePlaceholder: "e.g. no sauce, 2 eggs",
  recheck: "Re-check",
  apply: "Apply",
  guessLine: "Rough estimate. Add a note and re-check.",
  offlineLine: "Offline estimate. Check the numbers.",
} as const;

/** Worst case on the scan screen at once: the longest status (one chip). */
export const MEAL_SCAN_COPY: VisualCopy = [SCAN.statuses[2]];

/** Worst case on the result screen: `Unsure` chip, two-word warning, empty plate line, every label and button. */
export const MEAL_RESULT_COPY: VisualCopy = [
  CONFIDENCE.unsure,
  RESULT.ofDay,
  RESULT.protein,
  RESULT.carbs,
  RESULT.fat,
  WARNING.highSodium,
  RESULT.onPlate,
  RESULT.add,
  RESULT.noItems,
  RESULT.fix,
  RESULT.save,
];
