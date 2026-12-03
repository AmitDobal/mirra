/** Meal and fuel DTOs. Split out of `types.ts` to keep both files under 300 lines; re-exported there. */
export type MealSlot = "breakfast" | "lunch" | "dinner" | "snack";

/** Mirrors contracts `MealIngredientSchema`. */
export type MealIngredient = {
  readonly name: string;
  readonly grams?: number;
  readonly kcal?: number;
  readonly proteinG?: number;
  readonly carbsG?: number;
  readonly fatG?: number;
  readonly confidence?: number;
};

export type MealAnalysisStatus = "none" | "pending" | "ready" | "failed";
export type MealAnalysisSource = "openai" | "anthropic" | "heuristic";

/** Mirrors contracts `MealAnalysisBodyShape` — all optional / additive. */
export type MealAnalysisFields = {
  readonly fiberG?: number | null;
  readonly sugarG?: number | null;
  readonly sodiumMg?: number | null;
  readonly ingredients?: readonly MealIngredient[];
  readonly warnings?: readonly string[];
  readonly analysisStatus?: MealAnalysisStatus;
  readonly analysisSource?: MealAnalysisSource | null;
  readonly estimateConfidence?: number | null;
};

/** Mirrors contracts `MealResponseSchema`. */
export type Meal = MealAnalysisFields & {
  readonly id: string;
  readonly name: string;
  readonly mealSlot: MealSlot;
  readonly kcal: number;
  readonly proteinG: number;
  readonly carbsG: number;
  readonly fatG: number;
  /** Unix ms. */
  readonly eatenAt: number;
  readonly mediaId: string | null;
  readonly createdAt: number;
};

/** Mirrors contracts `MealBodySchema` — `mealSlot` + `kcal` are required. */
export type CreateMealBody = MealAnalysisFields & {
  readonly name: string;
  readonly mealSlot: MealSlot;
  readonly kcal: number;
  readonly proteinG?: number;
  readonly carbsG?: number;
  readonly fatG?: number;
  /** Unix ms. */
  readonly eatenAt?: number;
  readonly mediaId?: string | null;
};

export type MacroTotals = {
  readonly kcal: number;
  readonly proteinG: number;
  readonly carbsG: number;
  readonly fatG: number;
};

/** Mirrors contracts `FuelTodayResponseSchema`. */
export type FuelTodayResponse = {
  readonly date: string;
  readonly targets: MacroTotals;
  readonly logged: MacroTotals;
  readonly remaining: MacroTotals;
  readonly meals: readonly Meal[];
  /** Present once the API ships `water_logs`. */
  readonly hydration?: { readonly targetMl: number; readonly loggedMl: number } | null;
};
