/**
 * AMI-189 quiz v2 view models (arch onboarding-v2-motion §2–§5). Pure: no RN imports,
 * so `node --test` covers the header, goal clip, target layout, baseline and focus rules.
 */
import type { MotionClipId } from "../../motion/clips.generated";
import type { MuscleId } from "../anatomy/muscle-ids";

import type { AgeBand } from "./flow/flow-ctx";
import type { TargetDirection } from "./flow/flow-defaults";
import { QUIZ_STEP_IDS, type QuizStepId, type SectionId } from "./flow/flow-table";
import { resolveQuiz, sectionsOf, stepById, type SectionProgress } from "./flow/resolve-flow";
import type { ImageryMode } from "./flow/variants";
import type {
  BaselineLiftId,
  FocusAreaId,
  GoalId,
  OnboardingAnswers,
  StrengthBaselineRow,
  WeightUnit,
} from "./types";

// ── Persistent header (v3 §1.3, Stitch s03c) ────────────────────────────

/** Header gap under the status bar, then 48 pt row + 6 pt gap + 14 pt section caps. */
export const QUIZ_HEADER_TOP = 8;
export const QUIZ_HEADER_BODY = QUIZ_HEADER_TOP + 48 + 6 + 14;
/** Volt row sits 20 pt under the section caps. */
export const QUIZ_CONTENT_GAP = 20;

export type QuizHeaderState = {
  readonly index: number;
  readonly total: number;
  readonly section: SectionId;
  readonly sections: readonly SectionProgress[];
};

export const isQuizStep = (segment: string | undefined): segment is QuizStepId =>
  segment != null && (QUIZ_STEP_IDS as readonly string[]).includes(segment);

/** Header for the focused route, or `null` off the quiz (splash, give-backs, generating…). */
export const quizHeaderFor = (
  segment: string | undefined,
  answers: Pick<OnboardingAnswers, "goal" | "sex" | "experience" | "age">,
): QuizHeaderState | null => {
  if (!isQuizStep(segment)) return null;
  const quiz = resolveQuiz(answers);
  return {
    index: quiz.indexOf(segment),
    total: quiz.total,
    section: stepById(segment).section,
    sections: sectionsOf(answers, segment),
  };
};

// ── S03b goal motion (§2.3, §3) ─────────────────────────────────────────

export const GOAL_CLIP: Record<GoalId, MotionClipId> = {
  lose_fat: "goal-lose-fat",
  build_muscle: "goal-build-muscle",
  recomp: "goal-recomp",
  performance: "goal-strength",
  consistent: "goal-consistency",
};

/** Clip for the selected goal; nothing picked yet shows the store default (build muscle). */
export const goalClipFor = (goal: GoalId | null): MotionClipId => GOAL_CLIP[goal ?? "build_muscle"];

// ── S06b target variants (§2.3, §2.4) ───────────────────────────────────

export type TargetLayout = {
  /** `photo` = gendered athlete; `poster` = abstract goal clip frame (mixed imagery). */
  readonly hero: "photo" | "poster";
  readonly showPace: boolean;
  readonly showSkip: boolean;
  /** Aggressive card hidden for minors (guard, §2.5). */
  readonly showAggressive: boolean;
};

export const targetLayout = (
  direction: TargetDirection,
  mode: ImageryMode,
  ageBand: AgeBand,
): TargetLayout => ({
  hero: mode === "mixed" ? "poster" : "photo",
  showPace: direction !== "hold",
  showSkip: direction !== "hold",
  showAggressive: ageBand !== "minor",
});

// ── S06c strength baseline (§2.6, §2.7) ─────────────────────────────────

export const BASELINE_LIFTS: readonly BaselineLiftId[] = [
  "bench_press",
  "back_squat",
  "deadlift",
  "overhead_press",
];

export const LB_PER_KG = 2.20462;
export const REPS_MIN = 1;
export const REPS_MAX = 20;
const KG_MAX = 500;

/** Stepper increment in the user's unit: 2.5 kg or 5 lb. */
export const weightStep = (unit: WeightUnit): number => (unit === "kg" ? 2.5 : 5);

/** "Add set" starting values, in display units (round plate numbers). */
const START: Record<WeightUnit, Record<BaselineLiftId, number>> = {
  kg: { bench_press: 60, back_squat: 80, deadlift: 100, overhead_press: 40 },
  lb: { bench_press: 135, back_squat: 185, deadlift: 225, overhead_press: 95 },
};
const START_REPS = 5;

export const toKg = (value: number, unit: WeightUnit): number =>
  unit === "kg" ? value : Math.round((value / LB_PER_KG) * 100) / 100;

/** Display value in the user's unit, snapped to the stepper grid. */
export const displayWeight = (kg: number, unit: WeightUnit): number => {
  const step = weightStep(unit);
  const raw = unit === "kg" ? kg : kg * LB_PER_KG;
  return Math.round(raw / step) * step;
};

export const formatWeight = (kg: number, unit: WeightUnit): string => {
  const v = displayWeight(kg, unit);
  return Number.isInteger(v) ? `${v}` : v.toFixed(1);
};

export const startRow = (lift: BaselineLiftId, unit: WeightUnit): StrengthBaselineRow => ({
  lift,
  weightKg: toKg(START[unit][lift], unit),
  reps: START_REPS,
});

/** One stepper press (`dir` ±1) on the weight, in user units; never ≤0 or >500 kg. */
export const stepWeightKg = (kg: number, dir: 1 | -1, unit: WeightUnit): number => {
  const step = weightStep(unit);
  const maxDisplay = Math.floor((unit === "kg" ? KG_MAX : KG_MAX * LB_PER_KG) / step) * step;
  const next = Math.min(maxDisplay, Math.max(step, displayWeight(kg, unit) + dir * step));
  return Math.min(KG_MAX, toKg(next, unit));
};

export const stepReps = (reps: number, dir: 1 | -1): number =>
  Math.min(REPS_MAX, Math.max(REPS_MIN, Math.round(reps) + dir));

export const baselineRow = (
  rows: readonly StrengthBaselineRow[] | null,
  lift: BaselineLiftId,
): StrengthBaselineRow | null => rows?.find((r) => r.lift === lift) ?? null;

/** Insert or replace a lift's row, kept in `BASELINE_LIFTS` order. */
export const upsertBaseline = (
  rows: readonly StrengthBaselineRow[] | null,
  row: StrengthBaselineRow,
): StrengthBaselineRow[] => {
  const rest = (rows ?? []).filter((r) => r.lift !== row.lift);
  return [...rest, row].sort((a, b) => BASELINE_LIFTS.indexOf(a.lift) - BASELINE_LIFTS.indexOf(b.lift));
};

/** Clear a lift; the last clear returns `null` (same as "Not sure yet"). */
export const clearBaseline = (
  rows: readonly StrengthBaselineRow[] | null,
  lift: BaselineLiftId,
): StrengthBaselineRow[] | null => {
  const rest = (rows ?? []).filter((r) => r.lift !== lift);
  return rest.length ? rest : null;
};

// ── S06d focus preview (§2.4) ───────────────────────────────────────────

/** Muscles the anatomy preview lights for each focus chip (front + back art). */
export const FOCUS_MUSCLES: Record<FocusAreaId, readonly MuscleId[]> = {
  glutes: ["glutes"],
  legs: ["quads", "hamstrings", "adductors", "calves"],
  core: ["abs", "obliques"],
  arms: ["biceps", "triceps", "forearms"],
  shoulders: ["front_delts", "side_delts", "rear_delts"],
  back: ["lats", "upper_back", "lower_back", "traps"],
  chest: ["chest"],
};

export const focusMuscles = (
  areas: readonly FocusAreaId[],
): { id: MuscleId; role: "primary" }[] => {
  const seen = new Set<MuscleId>();
  for (const area of areas) for (const m of FOCUS_MUSCLES[area]) seen.add(m);
  return [...seen].map((id) => ({ id, role: "primary" as const }));
};

/** Anatomy art for the preview: unknown / prefer-not uses the male art (AMI-175 rule). */
export const anatomySexFor = (sex: OnboardingAnswers["sex"]): "female" | "male" =>
  sex === "female" ? "female" : "male";

// ── S08 schedule (§2.5) ─────────────────────────────────────────────────

/** Midlife shows the "Balanced 48h recovery" note as a selected chip. */
export const recoveryAsChip = (band: AgeBand): boolean => band === "midlife";
