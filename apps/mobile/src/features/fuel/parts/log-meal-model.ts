/** Pure model for S51 Log meal (no React Native imports, unit-tested). */

export type QuickAdd = {
  readonly name: string;
  readonly chip: string;
  readonly calories: number;
  readonly proteinG: number;
};

export const QUICK_ADDS: readonly QuickAdd[] = [
  { name: "Whey Shake", chip: "Whey +25g", calories: 120, proteinG: 25 },
  { name: "2 Large Eggs", chip: "2 eggs +12g", calories: 140, proteinG: 12 },
  { name: "Greek Yogurt", chip: "Yogurt +18g", calories: 150, proteinG: 18 },
];

export const KCAL_STEP = 50;
export const KCAL_MAX = 5000;
export const PROTEIN_STEP = 5;
export const PROTEIN_MAX = 500;
export const DEFAULT_MEAL_NAME = "Manual meal";

/** Clamp a stepper value to 0..max, whole numbers only. */
export const clampAmount = (n: number, max: number): number =>
  Number.isFinite(n) ? Math.min(max, Math.max(0, Math.round(n))) : 0;

/** Typed stepper text → number (digits only; empty = 0). */
export const parseAmount = (text: string, max: number): number =>
  clampAmount(Number(text.replace(/[^0-9]/g, "")) || 0, max);

export type MealTotals = {
  readonly kcal: number;
  readonly protein: number;
  readonly carbs: number;
  readonly fat: number;
};

/** Base + picked quick adds, with carbs/fat derived from the kcal left after protein (55% carbs). */
export const mealTotals = (baseKcal: number, baseProtein: number, picked: readonly string[]): MealTotals => {
  const adds = QUICK_ADDS.filter((a) => picked.includes(a.name));
  const kcal = Math.max(0, baseKcal) + adds.reduce((n, a) => n + a.calories, 0);
  const protein = Math.max(0, baseProtein) + adds.reduce((n, a) => n + a.proteinG, 0);
  const rest = Math.max(0, kcal - protein * 4);
  const carbs = Math.round((rest * 0.55) / 4);
  const fat = Math.max(0, Math.round((rest - carbs * 4) / 9));
  return { kcal, protein, carbs, fat };
};

/** Saved meal name: typed name (or the default) plus `+ adds` when quick adds are picked. */
export const mealName = (typed: string, picked: readonly string[]): string => {
  const base = typed.trim() || DEFAULT_MEAL_NAME;
  return picked.length ? `${base} + adds` : base;
};

/** Toggle one quick add in the picked list. */
export const toggleAdd = (picked: readonly string[], name: string): string[] =>
  picked.includes(name) ? picked.filter((n) => n !== name) : [...picked, name];

/** Save toast line: derived macros so the user sees what was stored. */
export const savedLine = (t: MealTotals): string => `${t.protein}g P · ${t.carbs}g C · ${t.fat}g F`;

/** Nothing to save: no kcal and no protein. */
export const isEmptyMeal = (t: MealTotals): boolean => t.kcal <= 0 && t.protein <= 0;

/** Default slot from the local hour: breakfast < 11, lunch < 16, dinner < 22, else snack. */
export const slotForHour = (hour: number): "Breakfast" | "Lunch" | "Dinner" | "Snack" =>
  hour >= 4 && hour < 11 ? "Breakfast" : hour >= 11 && hour < 16 ? "Lunch" : hour >= 16 && hour < 22 ? "Dinner" : "Snack";
