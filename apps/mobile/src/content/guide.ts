/**
 * r6 discoverability copy (spec docs/02-design/r6-discoverability.md §1-§4). One term per
 * thing: these labels are the same word on Today, the guide, the chat and Fuel.
 */
export const ENTRY = {
  askVolt: "Ask Volt",
  rebuild: "Rebuild week",
  mealPlan: "Meal plan",
  myWorkouts: "My workouts",
  history: "History",
  /** Lilac tag on an AI entry for a free account. Copy rule C-8: never "unlock". */
  pro: "Pro",
  seePlans: "See plans",
} as const;

export type EntryId = "askVolt" | "rebuild" | "mealPlan" | "myWorkouts";

type GuideRow = { readonly id: EntryId; readonly title: string; readonly line: string };

const rows: readonly GuideRow[] = [
  { id: "askVolt", title: ENTRY.askVolt, line: "Ask me anything about training" },
  { id: "rebuild", title: ENTRY.rebuild, line: "Missed days? I rebuild your week" },
  { id: "mealPlan", title: ENTRY.mealPlan, line: "I plan your meals every day" },
  { id: "myWorkouts", title: ENTRY.myWorkouts, line: "Make your own, or ask me" },
];

/** Guide rows: each is a real button to the real place. Lines ≤ 8 words (test-enforced). */
export const GUIDE = {
  title: "Here is how I help",
  screenTitle: "How Mirra works",
  start: "Start training",
  later: "Find this later in You",
  rows,
} as const;

/** Free view of a Pro-only screen reached by a deep link (spec §4). */
export const PRO_ONLY = {
  chat: "I coach Pro members",
  rebuild: "Rebuilds are part of Pro",
} as const;

/** Shown when a linked screen is not in this build yet (`app/+not-found.tsx`). */
export const NOT_READY = {
  title: "Coming soon",
  line: "This part is not ready yet",
  back: "Go back",
} as const;
