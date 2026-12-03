import type { VisualCopy } from "./visual-budget";

/** Fuel tab + Log meal copy (visual-first r4, spec §4.2/§4.3). Short on purpose: P8. */
export const FUEL = {
  title: "Fuel",
  left: "Left today",
  over: "Over today",
  snapMeal: "Snap a meal",
  log: "Log",
  protein: "Protein",
  carbs: "Carbs",
  fat: "Fat",
  plan: "Today's meals",
  /** The explicit AI tap for a meal plan (r6-discoverability §4). Pro only. */
  buildWithVolt: "Build with Volt",
  logged: "Logged",
  planMeals: "Plan my meals",
  building: "Building…",
  emptyMeals: "No meals yet",
  snapOne: "Snap a meal",
  info: "Estimate from your plan and logged meals.",
  signInTitle: "Sign in first",
  signInBody: "Then Mirra plans your meals.",
} as const;

export const LOG_MEAL = {
  title: "Log meal",
  slots: ["Breakfast", "Lunch", "Dinner", "Snack"],
  snap: "Snap",
  photo: "Photo",
  describe: "Describe",
  orType: "Or type it",
  name: "Meal name",
  kcal: "Kcal",
  protein: "Protein",
  quickAdd: "Quick add",
  saveMeal: "Save meal",
  saved: "Saved",
  saving: "Saving…",
  saveFailed: "Couldn't save. Try again.",
} as const;

/** What the first screen shows, counted by the visual budget test. */
export const FUEL_COPY: VisualCopy = [
  FUEL.title,
  FUEL.left,
  FUEL.snapMeal,
  FUEL.log,
  FUEL.protein,
  FUEL.carbs,
  FUEL.fat,
  FUEL.plan,
  FUEL.logged,
];

export const LOG_MEAL_COPY: VisualCopy = [
  LOG_MEAL.title,
  ...LOG_MEAL.slots,
  LOG_MEAL.snap,
  LOG_MEAL.photo,
  LOG_MEAL.describe,
  LOG_MEAL.orType,
  LOG_MEAL.name,
  LOG_MEAL.kcal,
  LOG_MEAL.protein,
  LOG_MEAL.quickAdd,
  LOG_MEAL.saveMeal,
];
