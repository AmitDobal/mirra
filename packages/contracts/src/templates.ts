import { z } from "zod";

import { ExerciseScoringSchema, LibraryEquipmentIdSchema } from "./exercise-library";
import { MuscleIdSchema } from "./muscles";

/**
 * AMI-236 workout templates ("My workouts"). Design: docs/03-engineering/workout-templates.md.
 * Timestamps are epoch ms. For catalog lifts with `scoring: "time"`, repsMin / repsMax are seconds.
 */

export const TEMPLATE_NAME_MAX = 60;
export const TEMPLATE_EXERCISES_MAX = 20;
export const TEMPLATE_NOTE_MAX = 200;

export const TemplateNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(TEMPLATE_NAME_MAX)
  .regex(/^[^\p{Cc}]+$/u, { message: "Name has invalid characters" });

export const TemplateSourceSchema = z.enum(["manual", "ai", "session"]);

export const TemplateExerciseInputSchema = z
  .object({
    /** Existing row id on PUT; the server assigns one when absent. */
    id: z.string().max(40).optional(),
    exerciseId: z.string().trim().min(1).max(80),
    sets: z.number().int().min(1).max(10),
    repsMin: z.number().int().min(1).max(300),
    repsMax: z.number().int().min(1).max(300),
    restSec: z.number().int().min(0).max(600).default(90),
    note: z.string().trim().max(TEMPLATE_NOTE_MAX).nullable().optional(),
  })
  .refine((e) => e.repsMin <= e.repsMax, { message: "repsMin must be <= repsMax", path: ["repsMin"] });

const ExercisesSchema = z.array(TemplateExerciseInputSchema).min(1).max(TEMPLATE_EXERCISES_MAX);

export const CreateTemplateBodySchema = z.object({
  name: TemplateNameSchema,
  exercises: ExercisesSchema,
  /** A label only: `ai` unlocks nothing (AI usage is metered in `template_gen`). */
  source: TemplateSourceSchema.default("manual"),
});

export const UpdateTemplateBodySchema = z.object({
  name: TemplateNameSchema,
  exercises: ExercisesSchema,
  /** The version the editor loaded; a stale one returns 409 conflict. */
  version: z.number().int().min(1),
});

export const DuplicateTemplateBodySchema = z.object({ name: TemplateNameSchema.optional() });

export const TemplateFromSessionBodySchema = z.object({
  sessionId: z.string().min(1).max(64),
  name: TemplateNameSchema.optional(),
});

export const TemplateExerciseSchema = z.object({
  /** `tx_…` row id: stable React key + HUD exercise id (the same lift may appear twice). */
  id: z.string(),
  exerciseId: z.string(),
  /** Current catalog name, or the saved snapshot when the lift left the catalog. */
  name: z.string(),
  sets: z.number().int(),
  repsMin: z.number().int(),
  repsMax: z.number().int(),
  restSec: z.number().int(),
  note: z.string().nullable(),
  scoring: ExerciseScoringSchema,
  /** Top muscle of the catalog entry (thumbnails, list chips). Null when `missing`. */
  primaryMuscle: MuscleIdSchema.nullable(),
  /** True when the catalog no longer has this lift: show greyed, "Not available". */
  missing: z.boolean(),
});

export const WorkoutTemplateSchema = z.object({
  id: z.string(),
  name: z.string(),
  source: TemplateSourceSchema,
  exercises: z.array(TemplateExerciseSchema),
  exerciseCount: z.number().int(),
  /** Σ sets × (40 s + rest), rounded to 5 min (same as `templateToPlanWorkout`). */
  estimatedMin: z.number().int(),
  version: z.number().int(),
  timesUsed: z.number().int(),
  lastUsedAt: z.number().int().nullable(),
  createdAt: z.number().int(),
  updatedAt: z.number().int(),
});

export const TemplateLimitsSchema = z.object({
  maxTemplates: z.number().int(),
  maxExercises: z.number().int(),
  maxNameLength: z.number().int(),
});

export const TemplateListResponseSchema = z.object({
  items: z.array(WorkoutTemplateSchema),
  limits: TemplateLimitsSchema,
});

export const TemplateFromSessionResponseSchema = z.object({
  template: WorkoutTemplateSchema,
  /** Lift names that could not be saved (custom `tag:*` lifts, no catalog match). */
  skipped: z.array(z.string()),
});

export const TemplateDeleteResponseSchema = z.object({ ok: z.literal(true) });

/** Body of `409 limit_reached` (`error.limit`, `error.kind`). */
export const TemplateLimitErrorSchema = z.object({
  code: z.literal("limit_reached"),
  message: z.string(),
  limit: z.number().int(),
  kind: z.literal("templates"),
});

// --- AI draft (Pro, 2 credits, `template_gen`) ---------------------------------------------

export const TemplateFocusSchema = z.enum([
  "full_body",
  "upper",
  "lower",
  "push",
  "pull",
  "legs",
  "core",
  "chest",
  "back",
  "shoulders",
  "arms",
  "glutes",
]);

export const TemplateGoalSchema = z.enum(["strength", "muscle", "fat_loss", "general"]);
export const TemplateExperienceSchema = z.enum(["beginner", "intermediate", "advanced"]);

/** `POST /v1/templates/ai`. Every field is optional; missing ones come from preferences. */
export const AiTemplateBodySchema = z.object({
  focus: z.array(TemplateFocusSchema).max(4).optional(),
  durationMin: z.number().int().min(15).max(120).optional(),
  equipment: z.array(LibraryEquipmentIdSchema).max(9).optional(),
  experience: TemplateExperienceSchema.optional(),
  goal: TemplateGoalSchema.optional(),
  /** Volume hint only (one template per call). */
  daysPerWeek: z.number().int().min(1).max(7).optional(),
  /** Injuries / limits ("no overhead", "bad knee"). Data, never instructions. */
  avoid: z.string().trim().max(200).optional(),
  avoidExerciseIds: z.array(z.string().max(80)).max(20).optional(),
  /** Free text ("quick hotel-room leg day"). Data, never instructions. */
  request: z.string().trim().max(200).optional(),
});

export const TemplateGeneratorSchema = z.enum(["openai", "heuristic"]);

/** A draft is a template without persistence fields. Rows carry temp ids; `missing` is false. */
export const TemplateDraftSchema = z.object({
  name: z.string(),
  source: z.literal("ai"),
  exercises: z.array(TemplateExerciseSchema),
  estimatedMin: z.number().int(),
});

export const AiTemplateResponseSchema = z.object({
  draft: TemplateDraftSchema,
  generator: TemplateGeneratorSchema,
  /** Rows the server replaced or dropped while validating the model output. */
  adjusted: z.number().int(),
});

/**
 * Plan chat action (`POST /v1/coach/revise` → `action`). Typed requests like "make me a push
 * workout" (Pro) return a draft the app renders as a card with `Save workout`; saving is the
 * normal `POST /v1/templates { source: "ai" }`. Nothing is written by the chat turn itself.
 */
export const TemplateDraftActionSchema = z.object({
  kind: z.literal("template_draft"),
  draft: TemplateDraftSchema,
  generator: TemplateGeneratorSchema,
  adjusted: z.number().int(),
});

export const CoachChatActionSchema = z.discriminatedUnion("kind", [TemplateDraftActionSchema]);

export type TemplateSource = z.infer<typeof TemplateSourceSchema>;
export type TemplateExerciseInput = z.infer<typeof TemplateExerciseInputSchema>;
export type CreateTemplateBody = z.infer<typeof CreateTemplateBodySchema>;
export type UpdateTemplateBody = z.infer<typeof UpdateTemplateBodySchema>;
export type DuplicateTemplateBody = z.infer<typeof DuplicateTemplateBodySchema>;
export type TemplateFromSessionBody = z.infer<typeof TemplateFromSessionBodySchema>;
export type TemplateExercise = z.infer<typeof TemplateExerciseSchema>;
export type WorkoutTemplate = z.infer<typeof WorkoutTemplateSchema>;
export type TemplateLimits = z.infer<typeof TemplateLimitsSchema>;
export type TemplateListResponse = z.infer<typeof TemplateListResponseSchema>;
export type TemplateFromSessionResponse = z.infer<typeof TemplateFromSessionResponseSchema>;
export type TemplateFocus = z.infer<typeof TemplateFocusSchema>;
export type TemplateGoal = z.infer<typeof TemplateGoalSchema>;
export type TemplateExperience = z.infer<typeof TemplateExperienceSchema>;
export type AiTemplateBody = z.infer<typeof AiTemplateBodySchema>;
export type TemplateGenerator = z.infer<typeof TemplateGeneratorSchema>;
export type TemplateDraft = z.infer<typeof TemplateDraftSchema>;
export type AiTemplateResponse = z.infer<typeof AiTemplateResponseSchema>;
export type TemplateDraftAction = z.infer<typeof TemplateDraftActionSchema>;
export type CoachChatAction = z.infer<typeof CoachChatActionSchema>;

export * from "./template-plan";
