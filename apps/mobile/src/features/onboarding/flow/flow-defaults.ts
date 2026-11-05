/**
 * Defaults + guards keyed by goal / experience / age band (AMI-186, arch §2.3, §2.5, §2.6).
 * Pure. Defaults only fill fields the user has not touched; guards always apply.
 */
import type {
  GoalId,
  OnboardingAnswers,
  PaceId,
  SessionMinutes,
  TouchedAnswers,
} from "../types";
import { ctxFromAnswers, EXPERIENCE_RANK, type FlowCtx } from "./flow-ctx";

/** S06 stepper direction per goal; `null` = target step hidden. */
export type TargetDirection = "down" | "up" | "hold";

export const TARGET_DIRECTION: Record<GoalId, TargetDirection | null> = {
  lose_fat: "down",
  build_muscle: "up",
  recomp: "hold",
  performance: null,
  consistent: null,
};

export type TargetRange = { readonly min: number; readonly max: number; readonly initial: number };

const STEPPER_MIN = 40;
const STEPPER_MAX = 200;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Weight (kg) at BMI 18.5 for this height. */
export const bmiFloorKg = (heightCm: number): number => {
  const m = heightCm / 100;
  return Math.ceil(18.5 * m * m);
};

/**
 * Goal-weight range + default for the direction (§2.3):
 * down: round(w×0.92) in [BMI 18.5 weight, w−1] · up: round(w×1.04) in [w+1, w×1.2] · hold: w in w±3.
 */
export const targetRange = (
  direction: TargetDirection,
  weightKg: number,
  heightCm: number,
): TargetRange => {
  const w = Math.round(weightKg);
  let min: number;
  let max: number;
  let initial: number;
  if (direction === "down") {
    max = w - 1;
    min = Math.min(bmiFloorKg(heightCm), max);
    initial = Math.round(w * 0.92);
  } else if (direction === "up") {
    min = w + 1;
    max = Math.max(min, Math.floor(w * 1.2));
    initial = Math.round(w * 1.04);
  } else {
    min = w - 3;
    max = w + 3;
    initial = w;
  }
  min = clamp(min, STEPPER_MIN, STEPPER_MAX);
  max = clamp(max, min, STEPPER_MAX);
  return { min, max, initial: clamp(initial, min, max) };
};

export const inTargetRange = (kg: number, range: TargetRange): boolean =>
  kg >= range.min && kg <= range.max;

const MWF = [true, false, true, false, true, false, false];
const MTTHF = [true, true, false, true, true, false, false];

type Schedule = { trainingDays: boolean[]; sessionMinutes: SessionMinutes };

/** §2.5 experience table → §2.3 goal overrides → §2.5 age caps. */
export const scheduleDefault = (ctx: FlowCtx): Schedule => {
  const rank = EXPERIENCE_RANK[ctx.experience];
  let trainingDays = rank >= 2 ? MTTHF : MWF;
  let sessionMinutes: SessionMinutes = ctx.experience === "new" ? 30 : rank === 3 ? 60 : 45;
  if (ctx.goal === "performance" && rank >= 2) sessionMinutes = 60;
  if (ctx.goal === "consistent") {
    trainingDays = MWF;
    sessionMinutes = 30;
  }
  if ((ctx.ageBand === "minor" || ctx.ageBand === "senior") && sessionMinutes > 45) {
    sessionMinutes = 45;
  }
  return { trainingDays: [...trainingDays], sessionMinutes };
};

/** Pace is never "aggressive" for minors (guard, applies even when touched). */
export const allowedPace = (ctx: FlowCtx, pace: PaceId): PaceId =>
  ctx.ageBand === "minor" ? "steady" : pace;

export type DefaultFields = Pick<
  OnboardingAnswers,
  "goalWeightKg" | "pace" | "trainingDays" | "sessionMinutes"
>;

/** Default values for the current context (before touched filtering). */
export const defaultsFor = (answers: OnboardingAnswers): DefaultFields => {
  const ctx = ctxFromAnswers(answers);
  const dir = TARGET_DIRECTION[ctx.goal];
  const target = dir ? targetRange(dir, answers.weightKg, answers.heightCm).initial : null;
  return { goalWeightKg: target, pace: "steady", ...scheduleDefault(ctx) };
};

/**
 * Fill untouched default fields, then apply guards. A touched goal weight that falls
 * outside the new direction's range (goal or weight changed) is reset to the default.
 */
export const applyDefaults = (
  answers: OnboardingAnswers,
  touched: TouchedAnswers,
): { answers: OnboardingAnswers; touched: TouchedAnswers } => {
  const ctx = ctxFromAnswers(answers);
  const d = defaultsFor(answers);
  const next: OnboardingAnswers = { ...answers };
  const nextTouched: TouchedAnswers = { ...touched };

  const dir = TARGET_DIRECTION[ctx.goal];
  if (dir && touched.goalWeightKg && answers.goalWeightKg != null) {
    const range = targetRange(dir, answers.weightKg, answers.heightCm);
    if (!inTargetRange(answers.goalWeightKg, range)) delete nextTouched.goalWeightKg;
  }

  for (const key of Object.keys(d) as (keyof DefaultFields)[]) {
    if (!nextTouched[key]) Object.assign(next, { [key]: d[key] });
  }
  next.pace = allowedPace(ctx, next.pace);
  return { answers: next, touched: nextTouched };
};
