/**
 * PLAN section view models (AMI-196): diet picks, the R5 fuel give-back and its targets.
 * Pure. Diet and avoid answers drive meal safety (server diet guard), so the rules here are
 * strict: `Anything` (`no_preference`) never sits next to a real diet.
 */
import { reflectCopy } from "@/content/onboarding-v3/reflect";
import { planCopy } from "@/content/onboarding-v3/plan";

import type { DietId, OnboardingAnswers, SexId } from "../../types";
import { splitAvoid } from "../training/chip-notes";

/** Picking `Anything` clears the other diets; picking a diet clears `Anything`. */
export const toggleDietPick = (diet: readonly DietId[], id: DietId): DietId[] => {
  if (diet.includes(id)) return diet.filter((d) => d !== id);
  if (id === "no_preference") return ["no_preference"];
  return [...diet.filter((d) => d !== "no_preference"), id];
};

/** Avoid chip words stored in `foodsToAvoid` (lower-case labels; the API reads the words). */
export const AVOID_WORDS: readonly string[] = Object.entries(planCopy.avoid.options)
  .filter(([id]) => id !== "other")
  .map(([, label]) => label.toLowerCase());

/** Protein g/kg by sex: mirrors the API plan band (`apps/api/src/lib/plan-tuning.ts`). */
const PROTEIN_G_PER_KG: Record<SexId, number> = { female: 1.9, male: 1.8, prefer_not: 1.85 };
const KCAL_MIN = 1400;

export type FuelTargets = { readonly kcal: number; readonly proteinG: number };

/**
 * Daily targets for the R5 echo: kcal from the goal engine's `kcalHint` (same number the
 * plan generator uses), protein from the plan band. Null when the engine has no hint.
 */
export const fuelTargets = (
  a: Pick<OnboardingAnswers, "sex" | "weightKg">,
  kcalHint: number | null,
): FuelTargets | null => {
  if (kcalHint == null || !(kcalHint > 0) || !(a.weightKg > 0)) return null;
  const kcal = Math.max(KCAL_MIN, Math.round(kcalHint / 10) * 10);
  const proteinG = Math.round((a.weightKg * PROTEIN_G_PER_KG[a.sex ?? "prefer_not"]) / 5) * 5;
  return { kcal, proteinG };
};

export type FuelView = { readonly big: string; readonly line: string };

/** Avoid echo: chip words + typed words, comma list, no trailing punctuation. */
export const avoidEcho = (foods: string): string => {
  const { picked, typed } = splitAvoid(foods, AVOID_WORDS);
  const typedWords = typed
    .split(",")
    .map((t) => t.trim().replace(/[.,;]+$/, ""))
    .filter(Boolean);
  return [...picked, ...typedWords].join(", ").toLowerCase();
};

/** R5: first real diet label + avoid echo (Stitch s09r), with the empty fallbacks. */
export const fuelView = (a: Pick<OnboardingAnswers, "diet" | "foodsToAvoid">): FuelView => {
  const c = reflectCopy.fuel;
  const first = a.diet.find((d) => d !== "no_preference");
  const avoid = avoidEcho(a.foodsToAvoid);
  if (!first && !avoid) return { big: c.none.big, line: c.none.line };
  return {
    big: first ? planCopy.diet.options[first] : c.none.big,
    line: avoid ? c.line(avoid) : c.nothingAvoided,
  };
};
