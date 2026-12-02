/**
 * Onboarding v3 YOU section copy (arch `onboarding-v3-volt.md` §2). Volt asks; no titles,
 * subtitles or "why we ask" lines. AMI-195 owns this file after AMI-194.
 */
import type { ScreenCopy } from "./budget";

const NEXT = "Next";
const SKIP = "Skip";

export const youCopy = {
  goal: {
    bubble: "What's the goal?",
    options: {
      lose_fat: "Lose fat",
      build_muscle: "Build muscle",
      recomp: "Recomp",
      performance: "Get stronger",
      consistent: "Get consistent",
    },
  },
  experience: {
    bubble: "How long have you lifted?",
    options: { new: "New", some_months: "Months", one_two_years: "1–2 years", three_plus: "3+ years" },
  },
  sex: {
    bubble: "Your sex, for the math?",
    options: { female: "Female", male: "Male", prefer_not: "Prefer not" },
  },
  age: { bubble: "How old are you?", buttons: [NEXT], options: { unit: "years" } },
  height: { bubble: "How tall are you?", buttons: [NEXT], options: { cm: "cm", ft: "ft" } },
  weight: { bubble: "What do you weigh today?", buttons: [NEXT], options: { kg: "kg", lb: "lb" } },
  targetDown: { bubble: "Goal weight?", buttons: [NEXT, SKIP] },
  targetUp: { bubble: "Goal weight?", buttons: [NEXT, SKIP] },
  pace: {
    bubble: "How fast?",
    options: { steady: "Steady", aggressive: "Faster" },
  },
  physique: {
    bubble: "Which look are you after?",
    buttons: [SKIP],
    options: {
      toned: "Toned",
      lean_cut: "Lean & cut",
      athletic: "Athletic",
      strong: "Strong",
      muscular: "Muscular",
    },
  },
  focus: {
    bubble: "Any areas to focus?",
    buttons: [NEXT, SKIP],
    options: {
      glutes: "Glutes",
      legs: "Legs",
      core: "Core",
      arms: "Arms",
      shoulders: "Shoulders",
      back: "Back",
      chest: "Chest",
    },
  },
} as const satisfies Record<string, ScreenCopy>;

/** Recomp holds: "Stay near 158 lb?" with the ±band under the ruler. */
export const targetHoldCopy = (weight: string): ScreenCopy => ({
  bubble: `Stay near ${weight}?`,
  buttons: [NEXT],
});
