/**
 * The onboarding quiz flow table (AMI-186, v3 AMI-194, arch `onboarding-v3-volt.md` §1).
 * One typed row per question: visibility (`when`), section, auto-advance, validation, and
 * the answer fields the step owns (cleared when hidden). Give-back rows (`reflect`) sit in
 * the same ordered list (`FLOW_ROWS`) but never count toward the total. Order = quiz order.
 */
import type { ExperienceId, GoalId, OnboardingAnswers, SexId } from "../types";
import type { FlowCtx } from "./flow-ctx";
import { inTargetRange, TARGET_DIRECTION, targetRange } from "./flow-defaults";

export const QUIZ_STEP_IDS = [
  "goal",
  "experience",
  "sex",
  "age",
  "height",
  "weight",
  "target",
  "pace",
  "physique",
  "focus",
  "strength-baseline",
  "equipment",
  "schedule",
  "session",
  "lifestyle",
  "cycle",
  "diet",
  "avoid",
  "cuisine",
  "trainer",
  "mirror",
] as const;

export type QuizStepId = (typeof QUIZ_STEP_IDS)[number];

/** Give-backs R0..R5 (arch §3); route `/(onboarding)/reflect/<id>`. */
export const REFLECT_IDS = ["rhythm", "burn", "target", "look", "week", "fuel"] as const;
export type ReflectId = (typeof REFLECT_IDS)[number];

export const SECTION_IDS = ["you", "training", "plan"] as const;
export type SectionId = (typeof SECTION_IDS)[number];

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
  readonly kind: "question";
  readonly id: QuizStepId;
  readonly section: SectionId;
  readonly when?: When;
  readonly variant?: VariantRule;
  /** Imagery slot kind: `hero` = single people photo, `cards` = F/M/F alternation when mixed. */
  readonly imagery?: "hero" | "cards";
  /** Single pick: advances 350 ms after the pick, no CTA (arch §1.2). */
  readonly auto?: true;
  /** `false` = step has a Skip; required steps gate Continue on `canContinue`. */
  readonly required: boolean;
  readonly canContinue: (a: OnboardingAnswers, ctx: FlowCtx) => boolean;
  /** Answer fields this step owns; reset to `BLANK` when hidden. */
  readonly owns: readonly AnswerKey[];
};

export type ReflectRow = {
  readonly kind: "reflect";
  readonly id: ReflectId;
  readonly section: SectionId;
  readonly when?: When;
};

export type FlowRow = FlowStep | ReflectRow;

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

const q = (row: Omit<FlowStep, "kind">): FlowStep => ({ kind: "question", ...row });
const r = (row: Omit<ReflectRow, "kind">): ReflectRow => ({ kind: "reflect", ...row });

const NOT_CONSISTENT: When = { notGoals: ["consistent"] };
const WEIGHT_GOALS: When = { goals: ["lose_fat", "build_muscle", "recomp"] };

export const FLOW_ROWS: readonly FlowRow[] = [
  // YOU
  q({ id: "goal", section: "you", auto: true, required: true, canContinue: (a) => a.goal != null, owns: [] }),
  q({ id: "experience", section: "you", auto: true, required: true, canContinue: (a) => a.experience != null, owns: [] }),
  r({ id: "rhythm", section: "you" }),
  q({ id: "sex", section: "you", auto: true, required: true, canContinue: (a) => a.sex != null, owns: [] }),
  q({ id: "age", section: "you", required: true, canContinue: always, owns: [] }),
  q({ id: "height", section: "you", required: true, canContinue: always, owns: [] }),
  q({ id: "weight", section: "you", required: true, canContinue: always, owns: [] }),
  r({ id: "burn", section: "you" }),
  q({
    id: "target",
    section: "you",
    when: WEIGHT_GOALS,
    variant: "direction",
    imagery: "hero",
    required: false,
    canContinue: targetOk,
    owns: ["goalWeightKg"],
  }),
  q({
    id: "pace",
    section: "you",
    when: { goals: ["lose_fat", "build_muscle"], minAge: 18 },
    auto: true,
    required: true,
    canContinue: always,
    owns: ["pace"],
  }),
  r({ id: "target", section: "you", when: WEIGHT_GOALS }),
  q({
    id: "physique",
    section: "you",
    when: NOT_CONSISTENT,
    variant: "sex",
    auto: true,
    required: false,
    canContinue: always,
    owns: ["physiqueTarget"],
  }),
  q({
    id: "focus",
    section: "you",
    when: NOT_CONSISTENT,
    variant: "sex",
    required: false,
    canContinue: (a) => a.focusAreas.length <= 3,
    owns: ["focusAreas"],
  }),
  r({ id: "look", section: "you", when: NOT_CONSISTENT }),
  // TRAINING
  q({
    id: "strength-baseline",
    section: "training",
    when: { goals: ["performance"], notExperience: ["new"] },
    required: false,
    canContinue: baselineOk,
    owns: ["strengthBaseline"],
  }),
  q({ id: "equipment", section: "training", required: true, canContinue: (a) => a.equipment.length > 0, owns: [] }),
  q({ id: "schedule", section: "training", required: true, canContinue: (a) => a.trainingDays.some(Boolean), owns: [] }),
  q({ id: "session", section: "training", auto: true, required: true, canContinue: always, owns: [] }),
  r({ id: "week", section: "training" }),
  q({ id: "lifestyle", section: "training", required: false, canContinue: always, owns: [] }),
  q({
    id: "cycle",
    section: "training",
    when: { sexes: ["female"] },
    auto: true,
    required: false,
    canContinue: always,
    owns: ["cycleAware"],
  }),
  // PLAN
  q({ id: "diet", section: "plan", required: true, canContinue: (a) => a.diet.length > 0, owns: [] }),
  q({ id: "avoid", section: "plan", required: false, canContinue: always, owns: [] }),
  r({ id: "fuel", section: "plan" }),
  q({
    id: "cuisine",
    section: "plan",
    required: true,
    canContinue: (a) =>
      a.cuisines.length > 0 && (!a.cuisines.includes("other") || a.cuisineOther.trim().length > 0),
    owns: [],
  }),
  q({ id: "trainer", section: "plan", required: true, canContinue: always, owns: [] }),
  q({
    id: "mirror",
    section: "plan",
    when: { minAge: 18 },
    variant: "goal",
    required: false,
    canContinue: always,
    owns: ["mirrorUri", "mirrorMediaId", "mirrorMediaOwnerId", "mirrorSkipped"],
  }),
];

/** Question rows only, in quiz order. */
export const FLOW_TABLE: readonly FlowStep[] = FLOW_ROWS.filter(
  (row): row is FlowStep => row.kind === "question",
);

/** Values an owned field returns to when its step is hidden. */
export const BLANK: Partial<OnboardingAnswers> = {
  goalWeightKg: null,
  pace: "steady",
  strengthBaseline: null,
  physiqueTarget: null,
  focusAreas: [],
  cycleAware: false,
  mirrorUri: null,
  mirrorMediaId: null,
  mirrorMediaOwnerId: null,
  mirrorSkipped: true,
};

/** Route of a quiz step / give-back, and the first post-quiz route. */
export const stepRoute = (id: QuizStepId) => `/(onboarding)/${id}` as const;
export const reflectRoute = (id: ReflectId) => `/(onboarding)/reflect/${id}` as const;
export const AFTER_QUIZ_ROUTE = "/(onboarding)/generating" as const;
