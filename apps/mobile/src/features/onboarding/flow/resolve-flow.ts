/**
 * Pure resolver over `FLOW_TABLE` (AMI-186): answers → visible steps, index/total,
 * next/prev, progress, variant. Routes never hardcode their neighbour or step number.
 */
import type { OnboardingAnswers, TouchedAnswers } from "../types";
import { ctxFromAnswers, type FlowAnswers, type FlowCtx } from "./flow-ctx";
import { TARGET_DIRECTION } from "./flow-defaults";
import {
  AFTER_QUIZ_ROUTE,
  BLANK,
  FLOW_TABLE,
  QUIZ_STEP_IDS,
  stepRoute,
  type FlowStep,
  type QuizStepId,
  type When,
} from "./flow-table";

export const matches = (when: When | undefined, ctx: FlowCtx): boolean => {
  if (!when) return true;
  if (when.goals && !when.goals.includes(ctx.goal)) return false;
  if (when.notGoals && when.notGoals.includes(ctx.goal)) return false;
  if (when.sexes && (ctx.sex == null || !when.sexes.includes(ctx.sex))) return false;
  if (when.minAge != null && ctx.age < when.minAge) return false;
  if (when.notExperience && when.notExperience.includes(ctx.experience)) return false;
  return true;
};

export const stepById = (id: QuizStepId): FlowStep => {
  const row = FLOW_TABLE.find((s) => s.id === id);
  if (!row) throw new Error(`Unknown quiz step: ${id}`);
  return row;
};

export const visibleSteps = (answers: FlowAnswers): QuizStepId[] => {
  const ctx = ctxFromAnswers(answers);
  return FLOW_TABLE.filter((s) => matches(s.when, ctx)).map((s) => s.id);
};

export const isStepVisible = (id: QuizStepId, answers: FlowAnswers): boolean =>
  matches(stepById(id).when, ctxFromAnswers(answers));

const tablePos = (id: QuizStepId) => QUIZ_STEP_IDS.indexOf(id);

export type ResolvedQuiz = {
  readonly steps: readonly QuizStepId[];
  readonly total: number;
  /** 1-based position. A hidden id gets the slot it would take (visible steps before it + 1). */
  indexOf: (id: QuizStepId) => number;
  /** Next visible step after `id` in table order; `null` after the last quiz step. */
  next: (id: QuizStepId) => QuizStepId | null;
  /** Previous visible step; `null` on the first step. */
  prev: (id: QuizStepId) => QuizStepId | null;
  /** `index / total`, clamped to [0, 1]. */
  progress: (id: QuizStepId) => number;
  /** Route to push after `id` (`generating` after the last quiz step). */
  nextRoute: (id: QuizStepId) => string;
};

export const resolveQuiz = (answers: FlowAnswers): ResolvedQuiz => {
  const steps = visibleSteps(answers);
  const before = (id: QuizStepId) => steps.filter((s) => tablePos(s) < tablePos(id));
  const after = (id: QuizStepId) => steps.filter((s) => tablePos(s) > tablePos(id));
  const indexOf = (id: QuizStepId) => before(id).length + 1;
  const next = (id: QuizStepId) => after(id)[0] ?? null;
  return {
    steps,
    total: steps.length,
    indexOf,
    next,
    prev: (id) => before(id).at(-1) ?? null,
    progress: (id) => Math.min(1, Math.max(0, indexOf(id) / Math.max(1, steps.length))),
    nextRoute: (id) => {
      const n = next(id);
      return n ? stepRoute(n) : AFTER_QUIZ_ROUTE;
    },
  };
};

/** Shorthands used by tests and routes. */
export const nextStep = (id: QuizStepId, a: FlowAnswers) => resolveQuiz(a).next(id);
export const prevStep = (id: QuizStepId, a: FlowAnswers) => resolveQuiz(a).prev(id);
export const progress = (id: QuizStepId, a: FlowAnswers) => resolveQuiz(a).progress(id);

/** Variant key for a step in this context; `null` when the row has no variant rule. */
export const variantFor = (id: QuizStepId, ctx: FlowCtx): string | null => {
  switch (stepById(id).variant) {
    case "direction":
      return TARGET_DIRECTION[ctx.goal];
    case "sex":
      return ctx.sex === "female" || ctx.sex === "male" ? ctx.sex : "neutral";
    case "cycle":
      return ctx.sex === "female" ? "female" : "default";
    case "goal":
      return ctx.goal;
    default:
      return null;
  }
};

/** Copy lookup key, e.g. `target.down`, `physique.female`, `goal`. */
export const copyKeyFor = (id: QuizStepId, ctx: FlowCtx): string => {
  const v = variantFor(id, ctx);
  return v ? `${id}.${v}` : id;
};

/**
 * Reset answers owned by now-hidden steps (and forget they were touched, so defaults
 * re-fill them if the step comes back). `cycleAware` is female-only.
 */
export const pruneHidden = (
  answers: OnboardingAnswers,
  touched: TouchedAnswers,
): { answers: OnboardingAnswers; touched: TouchedAnswers } => {
  const ctx = ctxFromAnswers(answers);
  const next: OnboardingAnswers = { ...answers };
  const nextTouched: TouchedAnswers = { ...touched };
  for (const step of FLOW_TABLE) {
    if (matches(step.when, ctx)) continue;
    for (const key of step.owns) {
      if (key in BLANK) Object.assign(next, { [key]: BLANK[key] });
      delete nextTouched[key];
    }
  }
  if (ctx.sex !== "female" && next.cycleAware) {
    next.cycleAware = false;
    delete nextTouched.cycleAware;
  }
  return { answers: next, touched: nextTouched };
};
