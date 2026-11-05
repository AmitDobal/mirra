/**
 * Pure resolver over `FLOW_ROWS` (AMI-186, v3 AMI-194): answers → visible questions,
 * index/total (questions only), next/prev, progress, variant, and the route after a
 * question (a give-back when one follows) or after a give-back (the next question).
 * Routes never hardcode their neighbour or step number.
 */
import type { OnboardingAnswers, TouchedAnswers } from "../types";
import { ctxFromAnswers, type FlowAnswers, type FlowCtx } from "./flow-ctx";
import { TARGET_DIRECTION } from "./flow-defaults";
import {
  AFTER_QUIZ_ROUTE,
  BLANK,
  FLOW_ROWS,
  FLOW_TABLE,
  reflectRoute,
  stepRoute,
  type FlowRow,
  type FlowStep,
  type QuizStepId,
  type ReflectId,
  type SectionId,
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

/** Visible rows (questions + give-backs) in flow order. */
export const visibleRows = (answers: FlowAnswers): FlowRow[] => {
  const ctx = ctxFromAnswers(answers);
  return FLOW_ROWS.filter((row) => matches(row.when, ctx));
};

export const visibleSteps = (answers: FlowAnswers): QuizStepId[] => {
  const ctx = ctxFromAnswers(answers);
  return FLOW_TABLE.filter((s) => matches(s.when, ctx)).map((s) => s.id);
};

export const isStepVisible = (id: QuizStepId, answers: FlowAnswers): boolean =>
  matches(stepById(id).when, ctxFromAnswers(answers));

const rowPos = (kind: FlowRow["kind"], id: string): number =>
  FLOW_ROWS.findIndex((row) => row.kind === kind && row.id === id);

const routeOf = (row: FlowRow | undefined): string => {
  if (!row) return AFTER_QUIZ_ROUTE;
  return row.kind === "question" ? stepRoute(row.id) : reflectRoute(row.id);
};

export type ResolvedQuiz = {
  readonly steps: readonly QuizStepId[];
  /** Visible questions; give-backs never count. */
  readonly total: number;
  /** 1-based position. A hidden id gets the slot it would take (visible steps before it + 1). */
  indexOf: (id: QuizStepId) => number;
  /** Next visible question after `id`; `null` after the last quiz step. */
  next: (id: QuizStepId) => QuizStepId | null;
  /** Previous visible question; `null` on the first step. */
  prev: (id: QuizStepId) => QuizStepId | null;
  /** `index / total`, clamped to [0, 1]. */
  progress: (id: QuizStepId) => number;
  /** Route after `id`: a visible give-back if one comes first, else the next question. */
  nextRoute: (id: QuizStepId) => string;
  /** Route after give-back `id`: the next visible question (or `generating`). */
  afterReflect: (id: ReflectId) => string;
};

export const resolveQuiz = (answers: FlowAnswers): ResolvedQuiz => {
  const rows = visibleRows(answers);
  const steps = rows.filter((row): row is FlowStep => row.kind === "question").map((s) => s.id);
  const qPos = (id: QuizStepId) => rowPos("question", id);
  const before = (id: QuizStepId) => steps.filter((s) => qPos(s) < qPos(id));
  const after = (id: QuizStepId) => steps.filter((s) => qPos(s) > qPos(id));
  const indexOf = (id: QuizStepId) => before(id).length + 1;
  const rowAfter = (pos: number, questionsOnly: boolean) =>
    rows.find((row) => rowPos(row.kind, row.id) > pos && (!questionsOnly || row.kind === "question"));
  return {
    steps,
    total: steps.length,
    indexOf,
    next: (id) => after(id)[0] ?? null,
    prev: (id) => before(id).at(-1) ?? null,
    progress: (id) => Math.min(1, Math.max(0, indexOf(id) / Math.max(1, steps.length))),
    nextRoute: (id) => routeOf(rowAfter(qPos(id), false)),
    afterReflect: (id) => routeOf(rowAfter(rowPos("reflect", id), true)),
  };
};

/** Shorthands used by tests and routes. */
export const nextStep = (id: QuizStepId, a: FlowAnswers) => resolveQuiz(a).next(id);
export const prevStep = (id: QuizStepId, a: FlowAnswers) => resolveQuiz(a).prev(id);
export const progress = (id: QuizStepId, a: FlowAnswers) => resolveQuiz(a).progress(id);

export type SectionProgress = {
  readonly id: SectionId;
  /** Visible questions in the section (segment width ∝ size). */
  readonly size: number;
  /** Questions reached in the section, current one included (segment fill = done / size). */
  readonly done: number;
};

/** Header segments for `current` (arch §1.3). Sections with no visible question keep size 0. */
export const sectionsOf = (answers: FlowAnswers, current: QuizStepId): SectionProgress[] => {
  const quiz = resolveQuiz(answers);
  const at = quiz.indexOf(current);
  const sections: SectionId[] = ["you", "training", "plan"];
  return sections.map((id) => {
    const inSection = quiz.steps.filter((s) => stepById(s).section === id);
    return { id, size: inSection.length, done: inSection.filter((s) => quiz.indexOf(s) <= at).length };
  });
};

/** True when the step advances on a single pick (no CTA). */
export const isAutoStep = (id: QuizStepId): boolean => stepById(id).auto === true;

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
 * re-fill them if the step comes back). `cycleAware` is owned by the female-only `cycle`.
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
  return { answers: next, touched: nextTouched };
};
