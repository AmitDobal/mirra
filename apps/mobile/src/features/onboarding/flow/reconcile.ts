/**
 * Store glue (AMI-186): when a context answer changes (goal, experience, sex, age,
 * body weight/height) re-resolve the flow, clear answers of now-hidden steps, then
 * refill untouched defaults and apply guards. Pure; `store.ts` calls it inside `set`.
 */
import type { OnboardingAnswers, TouchedAnswers } from "../types";
import { applyDefaults } from "./flow-defaults";
import { pruneHidden } from "./resolve-flow";

export type ReconcileState = { answers: OnboardingAnswers; touched: TouchedAnswers };

/** Mark `patch` keys touched (the user set them) and return the merged answers. */
export const markTouched = (
  touched: TouchedAnswers,
  patch: Partial<OnboardingAnswers>,
): TouchedAnswers => {
  const next: TouchedAnswers = { ...touched };
  for (const key of Object.keys(patch) as (keyof OnboardingAnswers)[]) next[key] = true;
  return next;
};

export const reconcileAnswers = (
  answers: OnboardingAnswers,
  touched: TouchedAnswers,
  patch: Partial<OnboardingAnswers> = {},
): ReconcileState => {
  const merged = { ...answers, ...patch };
  const pruned = pruneHidden(merged, markTouched(touched, patch));
  return applyDefaults(pruned.answers, pruned.touched);
};
