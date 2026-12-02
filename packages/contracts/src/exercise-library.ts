import { z } from "zod";

import { ExerciseMuscleSchema, MuscleGroupIdSchema, MuscleIdSchema } from "./muscles";

export const ExercisePatternSchema = z.enum(["push", "pull", "legs", "core"]);
export const ExerciseScoringSchema = z.enum(["load", "bodyweight", "reps", "time"]);
/** `library` = canonical entry, `ai` / `heuristic` = cached `tag:*` entry for an unknown lift. */
export const ExerciseSourceSchema = z.enum(["library", "ai", "heuristic"]);

/** Movement pattern (finer than `pattern`). AMI-200. */
export const ExerciseMovementSchema = z.enum([
  "squat",
  "hinge",
  "lunge",
  "horizontal_push",
  "vertical_push",
  "horizontal_pull",
  "vertical_pull",
  "isolation",
  "core_stability",
  "core_flexion",
  "rotation",
  "carry",
  "power",
  "conditioning",
]);
export const ExerciseLevelSchema = z.enum(["beginner", "intermediate", "advanced"]);

/** Library equipment ids (onboarding ids + medicine ball). */
export const LIBRARY_EQUIPMENT_IDS = [
  "barbell",
  "dumbbells",
  "kettlebell",
  "cables",
  "machines",
  "bands",
  "bodyweight",
  "bench",
  "medicine_ball",
] as const;
export const LibraryEquipmentIdSchema = z.enum(LIBRARY_EQUIPMENT_IDS);

/** `GET /v1/exercises/:canonicalId`. Library entry without standards numbers (arch §3, §6.5). */
export const LibraryExerciseResponseSchema = z.object({
  canonicalId: z.string(),
  name: z.string(),
  aliases: z.array(z.string()),
  equipment: z.array(z.string()),
  pattern: ExercisePatternSchema,
  muscles: z.array(ExerciseMuscleSchema),
  scoring: ExerciseScoringSchema,
  /** Bodyweight share counted as load (pull_up 1.0, push_up 0.65). Null for non-bodyweight lifts. */
  bwFactor: z.number().nullable(),
  /** True when the lift has a strength standard (counts toward tiers). */
  ranked: z.boolean(),
  /** AMI-183: logged load is ONE dumbbell (per hand), not the pair total. Old servers omit it. */
  loadPerHand: z.boolean().optional(),
  source: ExerciseSourceSchema,
  /** AMI-200 metadata. Library entries only; old servers and `tag:*` entries omit them. */
  movement: ExerciseMovementSchema.optional(),
  level: ExerciseLevelSchema.optional(),
  bodyweight: z.boolean().optional(),
  cue: z.string().optional(),
});

/** One row of `GET /v1/exercises` (list): compact, no aliases. */
export const ExerciseListItemSchema = z.object({
  canonicalId: z.string(),
  name: z.string(),
  pattern: ExercisePatternSchema,
  movement: ExerciseMovementSchema,
  level: ExerciseLevelSchema,
  primaryMuscle: MuscleIdSchema,
  muscles: z.array(ExerciseMuscleSchema),
  equipment: z.array(z.string()),
  scoring: ExerciseScoringSchema,
  bodyweight: z.boolean(),
  loadPerHand: z.boolean(),
  ranked: z.boolean(),
  cue: z.string(),
});

const csv = <T extends z.ZodTypeAny>(item: T) =>
  z
    .string()
    .optional()
    .transform((s) => (s ? s.split(",").map((x) => x.trim()).filter(Boolean) : []))
    .pipe(z.array(item).max(9));

/**
 * `GET /v1/exercises?query=&muscle=&equipment=&cursor=&limit=`.
 * `muscle`: muscle ids or group ids, comma list, any-of on primary movers.
 * `equipment`: library equipment ids, comma list, any-of.
 */
export const ExerciseListQuerySchema = z.object({
  query: z.string().trim().max(80).optional().default(""),
  muscle: csv(z.union([MuscleIdSchema, MuscleGroupIdSchema])),
  equipment: csv(LibraryEquipmentIdSchema),
  pattern: ExercisePatternSchema.optional(),
  level: ExerciseLevelSchema.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().max(200).optional(),
});

export const ExerciseListResponseSchema = z.object({
  items: z.array(ExerciseListItemSchema),
  /** Opaque; null on the last page. Only valid with the same query + filters. */
  nextCursor: z.string().nullable(),
  /** Matches across all pages. */
  total: z.number().int().min(0),
});

export type ExercisePattern = z.infer<typeof ExercisePatternSchema>;
export type ExerciseScoring = z.infer<typeof ExerciseScoringSchema>;
export type ExerciseSource = z.infer<typeof ExerciseSourceSchema>;
export type ExerciseMovement = z.infer<typeof ExerciseMovementSchema>;
export type ExerciseLevel = z.infer<typeof ExerciseLevelSchema>;
export type LibraryEquipmentId = z.infer<typeof LibraryEquipmentIdSchema>;
export type LibraryExerciseResponse = z.infer<typeof LibraryExerciseResponseSchema>;
export type ExerciseListItem = z.infer<typeof ExerciseListItemSchema>;
export type ExerciseListQuery = z.infer<typeof ExerciseListQuerySchema>;
export type ExerciseListQueryInput = z.input<typeof ExerciseListQuerySchema>;
export type ExerciseListResponse = z.infer<typeof ExerciseListResponseSchema>;
