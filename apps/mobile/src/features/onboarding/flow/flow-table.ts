/**
 * The onboarding quiz flow table (AMI-186, arch `onboarding-v2-motion.md` §2.2).
 * One typed row per step: visibility (`when`), variant rule, validation, and the answer
 * fields the step owns (cleared when the step becomes hidden). Order = quiz order.
 */
import type { ExperienceId, GoalId, OnboardingAnswers, SexId } from "../types";
import type { FlowCtx } from "./flow-ctx";
import { inTargetRange, TARGET_DIRECTION, targetRange } from "./flow-defaults";

export const QUIZ_STEP_IDS = [
  "goal",
  "experience",
  "body-stats",
  "target",
  "strength-baseline",
  "physique",
  "equipment",
  "schedule",
  "lifestyle",
  "diet",
  "cuisine",
  "trainer",
  "mirror",
] as const;

export type QuizStepId = (typeof QUIZ_STEP_IDS)[number];

/** All keys are ANDed; an absent key does not filter. */
export type When = {
  readonly goals?: readonly GoalId[];
  readonly notGoals?: readonly GoalId[];
  readonly sexes?: readonly SexId[];
  readonly minAge?: number;
  readonly notExperience?: readonly ExperienceId[];
};

/** Variant rule name → variant key (copy key = `<step>.<variant>`, see `variantFor`). */
export type VariantRule = "direction" | "sex" | "cycle" | "goal";

export type AnswerKey = keyof OnboardingAnswers;

export type FlowStep = {
  readonly id: QuizStepId;
  readonly when?: When;
  readonly variant?: VariantRule;
  /** Imagery slot kind: `hero` = single people photo, `cards` = F/M/F alternation when mixed. */
  readonly imagery?: "hero" | "cards";
  /** `false` = step has a Skip; required steps gate Continue on `canContinue`. */
  readonly required: boolean;
  readonly canContinue: (a: OnboardingAnswers, ctx: FlowCtx) => boolean;
  /** Answer fields this step owns; reset to `BLANK` when hidden. */
  readonly owns: readonly AnswerKey[];
};

const always = () => true;

const baselineOk = (a: OnboardingAnswers): boolean =>
  a.strengthBaseline == null ||
  (a.strengthBaseline.length <= 4 &&
    a.strengthBaseline.every((r) => r.weightKg > 0 && r.weightKg <= 500 && r.reps >= 1 && r.reps <= 20));

const targetOk = (a: OnboardingAnswers, ctx: FlowCtx): boolean => {
  const dir = TARGET_DIRECTION[ctx.goal];
  if (!dir || a.goalWeightKg == null) return true;
  return inTargetRange(a.goalWeightKg, targetRange(dir, a.weightKg, a.heightCm));
};

export const FLOW_TABLE: readonly FlowStep[] = [
  { id: "goal", required: true, canContinue: (a) => a.goal != null, owns: [] },
  { id: "experience", required: true, canContinue: (a) => a.experience != null, owns: [] },
  { id: "body-stats", required: true, canContinue: (a) => a.sex != null, owns: [] },
  {
    id: "target",
    when: { goals: ["lose_fat", "build_muscle", "recomp"] },
    variant: "direction",
    imagery: "hero",
    required: false,
    canContinue: targetOk,
    owns: ["goalWeightKg", "pace"],
  },
  {
    id: "strength-baseline",
    when: { goals: ["performance"], notExperience: ["new"] },
    required: false,
    canContinue: baselineOk,
    owns: ["strengthBaseline"],
  },
  {
    id: "physique",
    when: { notGoals: ["consistent"] },
    variant: "sex",
    required: false,
    canContinue: (a) => a.focusAreas.length <= 3,
    owns: ["physiqueTarget", "focusAreas"],
  },
  { id: "equipment", required: true, canContinue: (a) => a.equipment.length > 0, owns: [] },
  {
    id: "schedule",
    required: true,
    canContinue: (a) => a.trainingDays.some(Boolean),
    owns: [],
  },
  { id: "lifestyle", variant: "cycle", required: false, canContinue: always, owns: [] },
  { id: "diet", required: true, canContinue: (a) => a.diet.length > 0, owns: [] },
  {
    id: "cuisine",
    required: true,
    canContinue: (a) =>
      a.cuisines.length > 0 && (!a.cuisines.includes("other") || a.cuisineOther.trim().length > 0),
    owns: [],
  },
  { id: "trainer", required: true, canContinue: always, owns: [] },
  {
    id: "mirror",
    when: { minAge: 18 },
    variant: "goal",
    required: false,
    canContinue: always,
    owns: ["mirrorUri", "mirrorMediaId", "mirrorMediaOwnerId", "mirrorSkipped"],
  },
];

/** Values an owned field returns to when its step is hidden. */
export const BLANK: Partial<OnboardingAnswers> = {
  goalWeightKg: null,
  pace: "steady",
  strengthBaseline: null,
  physiqueTarget: null,
  focusAreas: [],
  mirrorUri: null,
  mirrorMediaId: null,
  mirrorMediaOwnerId: null,
  mirrorSkipped: true,
};

/** Route of a quiz step, and the first post-quiz route. */
export const stepRoute = (id: QuizStepId) => `/(onboarding)/${id}` as const;
export const AFTER_QUIZ_ROUTE = "/(onboarding)/generating" as const;
