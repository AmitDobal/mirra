import { z } from "zod";

import { DEFAULT_TRAINER_PERSONA, TrainerPersonaSchema } from "./trainer-persona";

export const SexSchema = z.enum(["female", "male", "unspecified"]);
export const PaceSchema = z.enum(["steady", "aggressive"]);
export const PrimaryGoalSchema = z.enum([
  "lose_fat",
  "build_muscle",
  "recomp",
  "consistency",
  "performance",
]);
export const ExperienceSchema = z.enum(["new", "months", "y1_2", "y3_plus"]);
export const SessionMinutesSchema = z.union([
  z.literal(20),
  z.literal(30),
  z.literal(45),
  z.literal(60),
]);
export const UnitsSchema = z.enum(["metric", "imperial"]);
export const TrainDaySchema = z.number().int().min(1).max(7);

export const CUISINE_STYLE_IDS = [
  "indian",
  "american",
  "chinese",
  "japanese",
  "mediterranean",
  "mexican",
  "middle_eastern",
  "korean",
  "thai",
  "other",
] as const;
export const CuisineStyleSchema = z.enum(CUISINE_STYLE_IDS);

/** Visual physique target — shapes volume, split bias, and macro tone. */
export const PHYSIQUE_TARGET_IDS = [
  "lean_cut",
  "athletic",
  "muscular",
  "toned",
  "strong",
] as const;
export const PhysiqueTargetSchema = z.enum(PHYSIQUE_TARGET_IDS);

/** Where the athlete trains this week — filters kit for coach/plan. */
export const TRAINING_LOCATION_IDS = ["gym", "home", "hotel"] as const;
export const TrainingLocationSchema = z.enum(TRAINING_LOCATION_IDS);

/** Onboarding v2 (AMI-186): optional body focus, max 3. */
export const FOCUS_AREA_IDS = ["glutes", "legs", "core", "arms", "shoulders", "back", "chest"] as const;
export const FocusAreaSchema = z.enum(FOCUS_AREA_IDS);

/** Strength baseline lifts (S06c). Ids match the exercise library (`apps/api/src/data/exercises`). */
export const STRENGTH_BASELINE_LIFTS = ["bench_press", "back_squat", "deadlift", "overhead_press"] as const;
export const StrengthBaselineLiftSchema = z.enum(STRENGTH_BASELINE_LIFTS);
export const StrengthBaselineEntrySchema = z.object({
  lift: StrengthBaselineLiftSchema,
  weightKg: z.number().positive().max(500),
  reps: z.number().int().min(1).max(20),
});

export const OnboardingPreferencesSchema = z.object({
  primaryGoal: PrimaryGoalSchema,
  experience: ExperienceSchema,
  equipment: z.array(z.string()).default([]),
  trainDays: z.array(TrainDaySchema).default([]),
  sessionMinutes: SessionMinutesSchema,
  dietTags: z.array(z.string()).default([]),
  foodsAvoid: z.string().nullable().optional(),
  /** Required (min 1): cuisines the user eats; meal catalog is filtered to these + universal foods. */
  cuisineStyles: z.array(CuisineStyleSchema).min(1),
  units: UnitsSchema.default("metric"),
  trainerPersona: TrainerPersonaSchema.default(DEFAULT_TRAINER_PERSONA),
  /** Optional look the user wants; null/omit when skipped. */
  physiqueTarget: PhysiqueTargetSchema.nullable().optional(),
  /** Free-text daily routine / likes / constraints for the coach. Max 2000. */
  lifestyleNotes: z.string().max(2000).nullable().optional(),
  /** Active training site; defaults to gym when unset. */
  trainingLocation: TrainingLocationSchema.default("gym"),
  /** Meals planned per day (1-4). Null/omit = default 4 slots (breakfast, lunch, snack, dinner). */
  mealsPerDay: z.number().int().min(1).max(4).nullable().optional(),
  /** Onboarding v2 (AMI-186), all optional so older clients/APIs are unaffected. */
  focusAreas: z.array(FocusAreaSchema).max(3).nullable().optional(),
  /** Female only: flex intensity around her cycle (coach asks; nothing tracked). */
  cycleAware: z.boolean().nullable().optional(),
  strengthBaseline: z.array(StrengthBaselineEntrySchema).max(4).nullable().optional(),
  /** Which flow table produced the answers, e.g. "onb-v2". */
  flowVersion: z.string().max(32).nullable().optional(),
});

export const OnboardingProfileSchema = z.object({
  sex: SexSchema.nullable().optional(),
  ageYears: z.number().int().min(13).max(100).nullable().optional(),
  heightCm: z.number().positive().nullable().optional(),
  weightKg: z.number().positive().nullable().optional(),
  goalWeightKg: z.number().positive().nullable().optional(),
  pace: PaceSchema.nullable().optional(),
  timezone: z.string().min(1),
  /** Confirmed `kind=mirror` media id (AMI-134). Ignored by the API if not owned / not a mirror. */
  mirrorMediaId: z.string().min(1).nullable().optional(),
});

/** S43 hold-to-commit (AMI-178). Null = "Not now"; omitted by older clients. */
export const OnboardingCommitmentSchema = z.object({ committedAt: z.number().int() });

export const OnboardingBodySchema = z.object({
  profile: OnboardingProfileSchema,
  preferences: OnboardingPreferencesSchema,
  /**
   * AMI-177: once onboarding is complete, PUT is rejected (409 already_onboarded)
   * unless the client explicitly re-ran the quiz this session and sends `reset: true`.
   */
  reset: z.boolean().optional(),
  commitment: OnboardingCommitmentSchema.nullable().optional(),
});

export const OnboardingResponseSchema = z.object({
  ok: z.literal(true),
  onboardingCompleted: z.boolean(),
});

export type Sex = z.infer<typeof SexSchema>;
export type Pace = z.infer<typeof PaceSchema>;
export type PrimaryGoal = z.infer<typeof PrimaryGoalSchema>;
export type Experience = z.infer<typeof ExperienceSchema>;
export type CuisineStyle = z.infer<typeof CuisineStyleSchema>;
export type PhysiqueTarget = z.infer<typeof PhysiqueTargetSchema>;
export type TrainingLocation = z.infer<typeof TrainingLocationSchema>;
export type FocusArea = z.infer<typeof FocusAreaSchema>;
export type StrengthBaselineLift = z.infer<typeof StrengthBaselineLiftSchema>;
export type StrengthBaselineEntry = z.infer<typeof StrengthBaselineEntrySchema>;
export type Units = z.infer<typeof UnitsSchema>;
export type OnboardingPreferences = z.infer<typeof OnboardingPreferencesSchema>;
export type OnboardingProfile = z.infer<typeof OnboardingProfileSchema>;
export type OnboardingCommitment = z.infer<typeof OnboardingCommitmentSchema>;
export type OnboardingBody = z.infer<typeof OnboardingBodySchema>;
export type OnboardingResponse = z.infer<typeof OnboardingResponseSchema>;
