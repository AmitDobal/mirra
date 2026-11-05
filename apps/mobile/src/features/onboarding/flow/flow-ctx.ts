/**
 * Flow context (AMI-186, arch `onboarding-v2-motion.md` §2.1). Pure, no RN imports.
 * Goal picks the path, sex picks the look, experience + age pick defaults and guards.
 */
import type { ExperienceId, GoalId, OnboardingAnswers, SexId } from "../types";

export type AgeBand = "minor" | "adult" | "midlife" | "senior";

export type FlowCtx = {
  readonly goal: GoalId;
  /** `null` until the sex step. */
  readonly sex: SexId | null;
  readonly experience: ExperienceId;
  readonly age: number;
  readonly ageBand: AgeBand;
};

export type FlowAnswers = Pick<OnboardingAnswers, "goal" | "sex" | "experience" | "age">;

/** Version tag sent as `preferences.flowVersion` (which table produced the answers). */
export const FLOW_VERSION = "onb-v3";

/** minor 13–17 · adult 18–39 · midlife 40–54 · senior 55+. */
export const ageBand = (age: number): AgeBand => {
  if (age < 18) return "minor";
  if (age < 40) return "adult";
  if (age < 55) return "midlife";
  return "senior";
};

/** Same fallbacks as `toOnboardingBody` (goal → build_muscle, experience → new). */
export const ctxFromAnswers = (a: FlowAnswers): FlowCtx => ({
  goal: a.goal ?? "build_muscle",
  sex: a.sex,
  experience: a.experience ?? "new",
  age: a.age,
  ageBand: ageBand(a.age),
});

/** Experience rank so rules can say "y1_2 or more". */
export const EXPERIENCE_RANK: Record<ExperienceId, number> = {
  new: 0,
  some_months: 1,
  one_two_years: 2,
  three_plus: 3,
};
