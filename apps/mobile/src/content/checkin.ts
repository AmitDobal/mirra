import type { VisualCopy } from "./visual-budget";

/**
 * Daily check-in (s67) + result (s68) copy, visual-first r4 §4.15 (AMI-211). Short on purpose: P8.
 *
 * Counting (spec §2, "pattern learned in onboarding"): like `onboarding-v3/budget.ts`, answer
 * options are not counted, only checked to be ≤2 words (`CHECKIN_OPTIONS`). The s67 prompt also
 * makes Note / Photo icon buttons whose one word is an icon caption, counted with the options.
 * Error lines show instead of nothing else and are not part of the first screen.
 */
export const CHECKIN = {
  ask: "How are you today?",
  energy: "Energy",
  sleep: "Sleep",
  sore: "Sore?",
  /** Ends of the energy row (audit C-02: icons alone said nothing). */
  energyLow: "Low",
  energyHigh: "High",
  note: "Note",
  noteAdded: "Note added",
  photo: "Photo",
  photoAdded: "Photo added",
  submit: "Update my day",
  busy: "Updating…",
  skip: "Skip today",
  close: "Close check-in",
  sleepOptions: { poor: "Poor", ok: "OK", great: "Great" },
  soreOptions: { none: "None", some: "Some", very: "Very" },
  areas: { shoulders: "Shoulders", legs: "Legs", back: "Back" },
  energyA11y: (n: number) => `Energy ${n} of 5`,
  noteA11y: (added: boolean) => (added ? "Edit note" : "Add note"),
  photoA11y: (added: boolean) => (added ? "Remove photo" : "Add photo"),
  noteSheetTitle: "Note",
  noteSheetSave: "Save",
  notePlaceholder: "Anything to add?",
  photoSheetTitle: "Photo",
  takePhoto: "Take photo",
  library: "Choose from library",
  cancel: "Cancel",
  cameraOff: "Camera is off.",
  cameraOffBody: "Allow it in Settings.",
  settings: "Settings",
  /** Rule 4: ≤8 words; the CTA (Update my day) is the one action. */
  failed: "Not saved. Check your connection",
} as const;

export type ResultLineId = "lighter" | "short" | "keep" | "rest";

export const CHECKIN_RESULT = {
  /** Volt's 2-word line, from the outcome. */
  line: {
    lighter: "Lighter day",
    short: "Shorter day",
    keep: "Plan stays",
    rest: "Rest day",
  } satisfies Record<ResultLineId, string>,
  lighter: "Lighter",
  keep: "Keep plan",
  short: (min: number) => `${min} min`,
  min: "min",
  fresh: "Fresh",
  sore: (area: string | null, very: boolean) =>
    area ? `${area} sore` : very ? "Very sore" : "Sore",
  /** Copy rule C-4: `Volume` → `Total sets`, `Fatigue` → `Tiredness`. */
  volume: "Total sets",
  fatigue: "Tiredness",
  /** Tag on the plan card. */
  changed: "New plan",
  same: "Today",
  done: "Looks good",
  keepOriginal: "Keep original",
  week: "Week preview",
  close: "Close",
  /** Icon-only chip under the Volt row; spoken, not shown. */
  autoA11y: "Auto-applied",
  energyA11y: (n: number) => `Energy ${n} of 5`,
  sleepA11y: (label: string) => `Sleep ${label}`,
  plansA11y: "Today's plan",
  changeA11y: (title: string, before: number, after: number) =>
    before === after ? `${title}, ${after} minutes` : `${title}, ${before} to ${after} minutes`,
} as const;

/** s67 options and icon captions: not counted, each must be ≤2 words. */
export const CHECKIN_OPTIONS: readonly string[] = [
  ...Object.values(CHECKIN.sleepOptions),
  ...Object.values(CHECKIN.soreOptions),
  ...Object.values(CHECKIN.areas),
  CHECKIN.note,
  CHECKIN.photo,
];

/** s67 first screen, counted. */
export const CHECKIN_COPY: VisualCopy = [
  CHECKIN.ask,
  CHECKIN.energy,
  CHECKIN.energyLow,
  CHECKIN.energyHigh,
  CHECKIN.sleep,
  CHECKIN.sore,
  CHECKIN.submit,
  CHECKIN.skip,
];

/** s68 worst case: longest line, two-word sore chip, all pills, both tiles, footer. */
export const CHECKIN_RESULT_COPY: VisualCopy = [
  CHECKIN_RESULT.line.lighter,
  CHECKIN_RESULT.changed,
  CHECKIN_RESULT.lighter,
  CHECKIN_RESULT.keep,
  CHECKIN_RESULT.short(20),
  CHECKIN_RESULT.volume,
  CHECKIN_RESULT.fatigue,
  CHECKIN_RESULT.done,
  CHECKIN_RESULT.keepOriginal,
  CHECKIN_RESULT.week,
];
