/**
 * My workouts (AMI-237, spec docs/02-design/r6-discoverability.md §6). The word "template" is
 * never shown (C-4). Pure strings and formatters: node tests import this file.
 */
export const MY_WORKOUTS = {
  title: "My workouts",
  seeAll: "See all",
  newWorkout: "New workout",
  ask: { row: "Ask Volt", rowSub: "Tell me what you want", pro: "Pro" },
  empty: { title: "No workouts yet", hint: "Build your first workout" },
  loadFailed: { title: "Couldn't load your workouts", hint: "Check your connection", retry: "Try again" },
  offlineList: "You're offline. These are your saved workouts",
  voltMade: "Volt made",
  start: "Start workout",
  edit: "Edit",
  rename: "Rename",
  duplicate: "Duplicate",
  delete: "Delete",
  cancel: "Cancel",
  more: (name: string) => `More for ${name}`,
  open: (name: string) => `Open ${name}`,
  notAvailable: "Not available",
  missingNote: (n: number) =>
    n === 1 ? "1 lift left the library. It is skipped" : `${n} lifts left the library. They are skipped`,
  nothingToStart: "No lift in this workout is available. Edit it first",
  deleteAsk: { title: "Delete this workout?", body: "Past sessions stay in your history" },
  liveOpen: { title: "Finish your current workout first", resume: "Resume" },
  renameTitle: "Rename workout",
  save: "Save",
} as const;

export const EDITOR = {
  titleNew: "New workout",
  titleEdit: "Edit workout",
  nameLabel: "Name",
  namePlaceholder: "Push day",
  addExercises: "Add exercises",
  save: "Save workout",
  saved: "Saved",
  sets: "Sets",
  repsFrom: "Reps from",
  repsTo: "Reps to",
  secondsFrom: "Seconds from",
  secondsTo: "Seconds to",
  rest: "Rest",
  note: "Note",
  notePlaceholder: "Slow on the way down",
  done: "Done",
  swap: "Swap lift",
  moveUp: "Move up",
  moveDown: "Move down",
  remove: (name: string) => `Remove ${name}`,
  editRow: (name: string) => `Edit ${name}`,
  drag: (name: string) => `Reorder ${name}`,
  discard: { title: "Discard changes?", keep: "Keep editing", discard: "Discard" },
  maxExercises: (n: number) => `${n} exercises is the most one workout holds`,
  reload: "Reload",
  loadFailed: "Couldn't open this workout",
} as const;

export const PICKER = {
  title: "Add exercises",
  swapTitle: "Swap lift",
  add: (n: number) => (n > 0 ? `Add ${n}` : "Add exercises"),
  pick: (name: string) => `Pick ${name}`,
  unpick: (name: string) => `Unpick ${name}`,
  full: (n: number) => `That's ${n}. One workout holds no more`,
} as const;

export const ASK = {
  title: "Ask Volt",
  question: "What kind of workout?",
  focus: "Focus",
  time: "Time",
  goal: "Goal",
  days: "Days a week",
  anything: "Anything else?",
  anythingPlaceholder: "No jumping, hotel gym",
  build: "Build it",
  uses: (n: number) => (n === 1 ? "Uses 1 credit" : `Uses ${n} credits`),
  building: "Building your workout",
  ready: "Here is your workout",
  failed: "Couldn't build it",
  tryAgain: "Try again",
  editFirst: "Edit first",
  save: "Save workout",
  saved: "Saved",
  openList: "Open My workouts",
  /** Honest label when the server fell back to the rules-based builder (no AI, no charge). */
  heuristic: "Built from your settings, without AI. No credits used",
  adjusted: (n: number) => (n === 1 ? "1 lift was swapped to fit your kit" : `${n} lifts were swapped to fit your kit`),
  free: {
    title: "Volt builds workouts for Pro",
    hint: "You can still build one by hand",
    plans: "See plans",
    byHand: "Build by hand",
  },
  busy: "Volt is still building. Give it a moment",
  limit: "That's today's limit for Volt workouts",
  saveFailed: "Couldn't save. Try again",
} as const;

export const SAVE_SESSION = {
  button: "Save as my workout",
  title: "Save as my workout",
  save: "Save workout",
  saved: "Saved",
  failed: "Couldn't save. Try again",
  skipped: (names: readonly string[]) => `Left out, not in the library: ${names.join(", ")}`,
  nothing: "Nothing in this session can be saved",
} as const;

/** Friendly lines for save / delete failures (see `template-errors.ts`). */
export const TEMPLATE_ERRORS = {
  limit: (max: number) => `You have ${max} workouts. Delete one to add another`,
  conflict: "This workout changed on another device. Reload to get the new one",
  gone: "This workout was deleted. Save to keep it as a new one",
  offline: "You're offline. Nothing is lost. Try again when you're back",
  rate: "Too many changes at once. Try again in a few minutes",
  invalid: "Something in this workout can't be saved. Check the lifts",
  unknown: "Couldn't save. Try again",
} as const;

export const FOCUS_CHIPS = [
  { id: "push", label: "Push" },
  { id: "pull", label: "Pull" },
  { id: "legs", label: "Legs" },
  { id: "full_body", label: "Full body" },
  { id: "core", label: "Core" },
] as const;

export const GOAL_CHIPS = [
  { id: "muscle", label: "Muscle" },
  { id: "strength", label: "Strength" },
  { id: "fat_loss", label: "Fat loss" },
  { id: "general", label: "General" },
] as const;

export const MINUTE_CHIPS = [30, 45, 60] as const;
export const DAY_CHIPS = [2, 3, 4, 5, 6] as const;
