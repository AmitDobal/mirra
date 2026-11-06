/**
 * Onboarding v3 PLAN section copy (arch `onboarding-v3-volt.md` §2). AMI-196 owns this file
 * after AMI-194. Avoid chips append to `foodsToAvoid` (no contract change).
 */
import { CUISINE_OPTIONS } from "../cuisines";
import type { ScreenCopy } from "./budget";

const NEXT = "Next";

export const planCopy = {
  diet: {
    bubble: "How do you eat?",
    buttons: [NEXT],
    options: {
      no_preference: "Anything",
      high_protein: "High protein",
      vegetarian: "Vegetarian",
      vegan: "Vegan",
      halal: "Halal",
      dairy_free: "Dairy-free",
      gluten_free: "Gluten-free",
    },
  },
  avoid: {
    bubble: "Anything you won't eat?",
    placeholder: "Type it",
    buttons: [NEXT, "Nothing"],
    options: {
      shellfish: "Shellfish",
      peanuts: "Peanuts",
      tree_nuts: "Tree nuts",
      eggs: "Eggs",
      dairy: "Dairy",
      soy: "Soy",
      pork: "Pork",
      beef: "Beef",
      other: "Other",
    },
  },
  cuisine: {
    bubble: "What food do you love?",
    placeholder: "Type it",
    buttons: [NEXT],
    options: Object.fromEntries(CUISINE_OPTIONS.map((o) => [o.id, o.label])),
  },
  trainer: { bubble: "How should I talk to you?", buttons: [NEXT] },
  mirror: {
    bubble: "Snap a starting photo?",
    helpers: ["Private to you"],
    buttons: ["Take photo", "Skip"],
  },
} as const satisfies Record<string, ScreenCopy>;

/** R5 target pills under the fuel line (numbers + units; "protein" is counted). */
export const fuelTargetCopy = {
  kcal: (kcal: number) => `${kcal.toLocaleString("en-US")} kcal`,
  protein: (grams: number) => `${grams} g protein`,
  a11y: (kcal: number, grams: number) => `About ${kcal} kcal and ${grams} grams of protein a day.`,
} as const;
