import { countWords } from "./onboarding-v3/budget";

/**
 * Word budgets for the r4 visual-first screens (spec `visual-first-r4.md` §2). Counted like
 * onboarding v3: visible words on the first 844 pt screen, minus numbers, units, dates and
 * legal lines. User content (meal names, chat) is not counted. Chip labels count.
 */
export const VISUAL_BUDGET = {
  fuel: 40,
  logMeal: 22,
  mealScan: 4,
  mealResult: 24,
  nutritionHistory: 26,
  progress: 24,
  compare: 8,
  goal: 30,
  strengthMap: 16,
  muscleDetail: 16,
  tierLadder: 14,
  rank: 18,
  exerciseDetail: 30,
  liveWorkout: 12,
  workoutComplete: 20,
  planChat: 36,
  rebuild: 24,
  checkIn: 14,
  checkInResult: 16,
  alerts: 48,
  you: 40,
  personalDetails: 12,
  paywall: 40,
} as const;

export type VisualScreenId = keyof typeof VISUAL_BUDGET;

/** Counted strings of one screen: every visible, non-user, non-legal string. */
export type VisualCopy = readonly string[];

/** Total counted words of a screen's copy. */
export const visualWords = (copy: VisualCopy): number =>
  copy.reduce((n, text) => n + countWords(text), 0);

/** Screens over budget (empty = pass). */
export const overBudget = (
  screens: Readonly<Partial<Record<VisualScreenId, VisualCopy>>>,
): readonly { readonly id: VisualScreenId; readonly words: number; readonly max: number }[] =>
  (Object.keys(screens) as VisualScreenId[]).flatMap((id) => {
    const words = visualWords(screens[id] ?? []);
    const max = VISUAL_BUDGET[id];
    return words > max ? [{ id, words, max }] : [];
  });
