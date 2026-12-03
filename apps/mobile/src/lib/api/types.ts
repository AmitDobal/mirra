/** Client DTO shapes aligned with docs/03-engineering/api.md — refine via contracts later. */
import type { OnboardingPreferences } from "@mirra/contracts";

import type { ExerciseMuscle } from "./exercise-library";

export type ApiErrorBody = {
  readonly error: {
    readonly code: string;
    readonly message: string;
  };
};

export type OnboardingPutBody = {
  readonly profile: {
    readonly sex?: "female" | "male" | "unspecified" | null;
    readonly ageYears?: number | null;
    readonly heightCm?: number | null;
    readonly weightKg?: number | null;
    readonly goalWeightKg?: number | null;
    readonly pace?: "steady" | "aggressive" | null;
    readonly timezone: string;
    /** Confirmed `kind=mirror` media id (AMI-134). */
    readonly mirrorMediaId?: string | null;
  };
  readonly preferences: {
    readonly primaryGoal:
      | "lose_fat"
      | "build_muscle"
      | "recomp"
      | "consistency"
      | "performance";
    readonly experience: "new" | "months" | "y1_2" | "y3_plus";
    readonly equipment?: string[];
    readonly trainDays?: number[];
    readonly sessionMinutes: 20 | 30 | 45 | 60;
    readonly dietTags?: string[];
    readonly foodsAvoid?: string | null;
    /** Required by the API (min 1). */
    readonly cuisineStyles: string[];
    readonly units?: "metric" | "imperial";
    readonly trainerPersona?: "drill" | "honey" | "wit" | "spark" | "zen" | "rival";
    readonly physiqueTarget?:
      | "lean_cut"
      | "athletic"
      | "muscular"
      | "toned"
      | "strong"
      | null;
    readonly lifestyleNotes?: string | null;
  } & Pick<OnboardingPreferences, "focusAreas" | "cycleAware" | "strengthBaseline" | "flowVersion">; // AMI-186 v2
  /** AMI-177: required to replace a completed onboarding (quiz re-run this session). */
  readonly reset?: boolean;
  /** S43 hold-to-commit (AMI-180); `null` = "Not now". */
  readonly commitment?: { readonly committedAt: number } | null;
};

export type PlanGenerateResponse = { readonly jobId: string };

export type PlanJobStatus =
  | "queued"
  | "running"
  | "done"
  | "succeeded"
  | "failed";

export type PlanJobResponse = {
  readonly status: PlanJobStatus;
  readonly planId?: string | null;
  readonly error?: string | null;
};

export type PlanExercise = {
  readonly id: string;
  readonly name: string;
  readonly cue?: string | null;
  readonly targetSets: number;
  readonly targetReps: string;
  /** Planned working load; absent until the plan generator provides one. */
  readonly targetLoadKg?: number | null;
  readonly restSec?: number | null;
  /** Library id (`bench_press`) or `tag:*` for an AI-tagged lift (AMI-161). Null = unresolved. */
  readonly canonicalId?: string | null;
  /** Muscle involvement from the API (AMI-161). Empty when unresolved. */
  readonly muscles?: readonly ExerciseMuscle[];
};

export type PlanWorkout = {
  readonly id: string;
  readonly title: string;
  readonly durationMin: number;
  readonly focus?: string | null;
  readonly exercises: readonly PlanExercise[];
};

export type PlanDay = {
  readonly id: string;
  readonly dayIndex: number;
  readonly date: string;
  readonly kind: string;
  readonly label?: string | null;
  readonly workout?: PlanWorkout | null;
};

export type CurrentPlan = {
  readonly id: string;
  readonly version: number;
  readonly status: string;
  readonly weekStart: string;
  readonly summary?: Record<string, unknown>;
  readonly days: readonly PlanDay[];
};

export type TodayResponse = {
  readonly date: string;
  readonly workout: PlanWorkout | null;
  readonly day?: {
    readonly id: string;
    readonly kind: string;
    readonly label?: string | null;
  };
  /** Legacy shape — prefer `fuel`. */
  readonly fuelRemaining?: {
    readonly calories?: number;
    readonly proteinG?: number;
  };
  readonly fuel?: {
    readonly kcalTarget?: number;
    readonly kcalLogged?: number;
    readonly kcalRemaining?: number;
    readonly proteinGTarget?: number;
    readonly proteinGLogged?: number;
  };
  readonly weekStrip?: readonly {
    date: string;
    kind: string;
    dayIndex?: number;
    label?: string | null;
    isToday?: boolean;
    done?: boolean;
  }[];
  readonly checkInDue: boolean;
  /** AMI-228: yesterday's planned session was skipped. Absent on old servers and offline. */
  readonly missedYesterday?: boolean;
  readonly summary?: Record<string, unknown>;
};

/** Mirrors contracts `CheckInStatusSchema`. */
export type CheckInStatus =
  | "done"
  | "partial"
  | "skipped"
  | "soreness"
  | "low_sleep"
  | "travel";

export type CheckIn = {
  readonly id: string;
  readonly localDate: string;
  readonly status: CheckInStatus;
  readonly note?: string | null;
  readonly triggeredRebuild?: boolean;
  readonly coachMessage?: string;
};

export type CreateCheckInBody = {
  readonly localDate: string;
  readonly status: CheckInStatus;
  readonly note?: string;
};

export type * from "./types-fuel";

/** Mirrors contracts workouts schemas. */
export type WorkoutSession = {
  readonly id: string;
  readonly workoutId: string | null;
  readonly startedAt: number;
  readonly endedAt: number | null;
  readonly rpe: number | null;
  readonly notes: string | null;
};

/** Exactly one of the two: a plan workout, or a workout from My workouts (AMI-236). */
export type StartWorkoutSessionBody = { readonly workoutId: string } | { readonly templateId: string };

/** `setIndex` is 1-based on the API. */
export type LogSetBody = {
  readonly exerciseId?: string | null;
  readonly exerciseName: string;
  readonly setIndex: number;
  readonly weightKg?: number | null;
  readonly reps?: number | null;
  readonly completed?: boolean;
};

export type SetLog = {
  readonly id: string;
  readonly sessionId: string;
  readonly exerciseId: string | null;
  readonly exerciseName: string;
  readonly setIndex: number;
  readonly weightKg: number | null;
  readonly reps: number | null;
  readonly completed: boolean;
  readonly loggedAt: number;
};

export type CompleteSessionBody = {
  readonly rpe?: number | null;
  readonly notes?: string | null;
};

export type CoachReadiness = "push" | "rest";

export type CoachVector = {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
  readonly recommended?: boolean;
};

export type CoachAdviseBody = {
  readonly readiness: CoachReadiness;
  readonly localDate?: string;
  readonly vectorId?: string;
};

/** Mirrors contracts `CoachPillSchema`. */
export type CoachPillTone = "calm" | "push" | "alert" | "win";

export type CoachPill = {
  readonly id: string;
  readonly label: string;
  readonly tone: CoachPillTone;
};

export type CoachAdviseResponse = {
  readonly message: string;
  readonly vectors?: readonly CoachVector[];
  readonly pills?: readonly CoachPill[];
  readonly coachMessage?: string;
  readonly source?: "openai" | "heuristic";
};
