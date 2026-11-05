/**
 * Give-back view models R0..R5 (arch v3 §3). Pure: built only from the user's answers or
 * existing engines, never an invented stat. Renderers (AMI-195 / AMI-196) style these.
 */
import { goalEngine, type GoalProjection } from "@mirra/contracts";

import { reflectCopy } from "@/content/onboarding-v3/reflect";
import { focusAreaCopy } from "@/content/onboarding-flow";
import { planCopy } from "@/content/onboarding-v3/plan";
import { shortDate, weightDeltaBetween, weightText } from "@/features/goal/goal-format";

import type { OnboardingAnswers, SexId } from "../../types";

export type ReflectView = { readonly big: string; readonly line: string };

/** Auto-advance after this long; tap skips (arch §3). */
export const REFLECT_MS = 2400;

const ENGINE_SEX: Record<SexId, "female" | "male" | "unspecified"> = {
  female: "female",
  male: "male",
  prefer_not: "unspecified",
};

const dayCount = (days: readonly boolean[]) => days.filter(Boolean).length;

/** R0: the default day count the flow already filled (`scheduleDefault`). */
export const rhythmView = (a: Pick<OnboardingAnswers, "trainingDays">): ReflectView => ({
  big: reflectCopy.rhythm.big(dayCount(a.trainingDays)),
  line: reflectCopy.rhythm.line,
});

/** R1: Mifflin-St Jeor BMR from the contracts engine, rounded to 10 kcal. */
export const burnView = (
  a: Pick<OnboardingAnswers, "sex" | "age" | "heightCm" | "weightKg">,
): ReflectView => {
  const kcal = goalEngine.bmr(ENGINE_SEX[a.sex ?? "prefer_not"], a.age, a.heightCm, a.weightKg);
  const rounded = Math.round(kcal / 10) * 10;
  return { big: reflectCopy.burn.big(rounded.toLocaleString("en-US")), line: reflectCopy.burn.line };
};

/** R2: projected date for the goal weight, the hold band, or "Steady" when skipped. */
export const targetView = (
  a: Pick<OnboardingAnswers, "goalWeightKg" | "weightKg" | "weightUnit" | "pace">,
  p: Pick<GoalProjection, "direction" | "band">,
): ReflectView => {
  const c = reflectCopy.target;
  if (p.direction === "hold") {
    const band = weightText(goalEngine.holdBandKg(a.weightKg), a.weightUnit);
    return { big: c.hold.big(band), line: c.hold.line };
  }
  if (a.goalWeightKg == null || !p.band.expected) return { big: c.skipped.big, line: c.skipped.line };
  const delta = weightDeltaBetween(a.weightKg, a.goalWeightKg, a.weightUnit);
  return { big: shortDate(p.band.expected), line: c.line(delta, c.pace[a.pace]) };
};

/** R3: picked focus areas, or "Balanced". */
export const lookView = (a: Pick<OnboardingAnswers, "focusAreas">): ReflectView =>
  a.focusAreas.length
    ? { big: a.focusAreas.map((f) => focusAreaCopy.labels[f]).join(" · "), line: reflectCopy.look.line }
    : { big: reflectCopy.look.none.big, line: reflectCopy.look.none.line };

/** R4: days × minutes. */
export const weekView = (a: Pick<OnboardingAnswers, "trainingDays" | "sessionMinutes">): ReflectView => {
  const n = dayCount(a.trainingDays);
  return { big: reflectCopy.week.big(n * a.sessionMinutes), line: reflectCopy.week.line(n, a.sessionMinutes) };
};

/** R5: first diet label + echo of what to avoid. */
export const fuelView = (a: Pick<OnboardingAnswers, "diet" | "foodsToAvoid">): ReflectView => {
  const c = reflectCopy.fuel;
  const first = a.diet.find((d) => d !== "no_preference");
  const avoid = a.foodsToAvoid.trim().replace(/\.$/, "").toLowerCase();
  if (!first && !avoid) return { big: c.none.big, line: c.none.line };
  return {
    big: first ? planCopy.diet.options[first] : c.none.big,
    line: avoid ? c.line(avoid) : c.nothingAvoided,
  };
};
