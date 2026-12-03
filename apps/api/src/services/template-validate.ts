import {
  estimateTemplateMinutes,
  type ExerciseScoring,
  type MuscleId,
  type TemplateExercise,
  type TemplateExerciseInput,
  type TemplateSource,
  type WorkoutTemplate,
} from "@mirra/contracts";

import type { workoutTemplates } from "../db/schema";
import { ApiError } from "../lib/errors";
import { libraryEntry, primaryMuscles, type LibraryExercise } from "../lib/exercise-library";
import { parseJson } from "../lib/json";
import { TEMPLATE_LIMITS } from "../lib/template-limits";

/** One row of `workout_templates.exercises_json`. `name` is a snapshot (catalog name at save). */
export type StoredTemplateExercise = {
  id: string;
  exerciseId: string;
  name: string;
  sets: number;
  repsMin: number;
  repsMax: number;
  restSec: number;
  note: string | null;
};

export type TemplateRow = typeof workoutTemplates.$inferSelect;

const ROW_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

/** `tx_` + 12 random chars: stable per row, unique within a template. */
export const newRowId = (): string => {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return `tx_${[...bytes].map((b) => ROW_ALPHABET[b % ROW_ALPHABET.length]).join("")}`;
};

/** Strip control characters (names / notes from models or old rows) and trim. */
export const cleanText = (s: string, max: number): string =>
  s.replace(/\p{Cc}/gu, " ").replace(/\s+/g, " ").trim().slice(0, max);

const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, Math.round(n)));

/** Bounds for one row: seconds for time lifts, reps otherwise. */
export const repBounds = (scoring: ExerciseScoring | null): [number, number] =>
  scoring === "time"
    ? [TEMPLATE_LIMITS.secondsMin, TEMPLATE_LIMITS.secondsMax]
    : [TEMPLATE_LIMITS.repsMin, TEMPLATE_LIMITS.repsMax];

/** Clamp a row to §3 bounds (AI drafts and from-session; user input is rejected instead). */
export const clampRow = (row: Omit<StoredTemplateExercise, "id" | "name">, scoring: ExerciseScoring | null) => {
  const [lo, hi] = repBounds(scoring);
  const repsMin = clamp(row.repsMin, lo, hi);
  const repsMax = clamp(Math.max(row.repsMax, repsMin), lo, hi);
  return {
    sets: clamp(row.sets, 1, TEMPLATE_LIMITS.maxSets),
    repsMin,
    repsMax,
    restSec: clamp(row.restSec, 0, TEMPLATE_LIMITS.restMaxSec),
  };
};

export const parseStored = (json: string): StoredTemplateExercise[] => parseJson<StoredTemplateExercise[]>(json, []);

/**
 * User input → stored rows. Every `exerciseId` must be a catalog id, except a row carried over
 * unchanged (same row `id` and `exerciseId`) from `previous` (PUT over a lift the catalog dropped).
 * Row ids: kept on PUT when they match a stored row, else a fresh `tx_` id (duplicates re-issued).
 */
export const validateExercises = (
  input: readonly TemplateExerciseInput[],
  previous: readonly StoredTemplateExercise[] = [],
): StoredTemplateExercise[] => {
  const prevById = new Map(previous.map((r) => [r.id, r]));
  const used = new Set<string>();
  const unknown: string[] = [];
  const badReps: string[] = [];
  const out: StoredTemplateExercise[] = [];
  for (const row of input) {
    const entry = libraryEntry(row.exerciseId);
    const prev = row.id ? prevById.get(row.id) : undefined;
    const carried = !entry && prev && prev.exerciseId === row.exerciseId ? prev : undefined;
    if (!entry && !carried) {
      unknown.push(row.exerciseId);
      continue;
    }
    const [lo, hi] = repBounds(entry?.scoring ?? null);
    if (entry && (row.repsMin < lo || row.repsMax > hi)) badReps.push(row.exerciseId);
    const id = row.id && prev && !used.has(row.id) ? row.id : newRowId();
    used.add(id);
    out.push({
      id,
      exerciseId: row.exerciseId,
      name: entry?.name ?? carried!.name,
      sets: row.sets,
      repsMin: row.repsMin,
      repsMax: row.repsMax,
      restSec: row.restSec,
      note: row.note ? cleanText(row.note, TEMPLATE_LIMITS.maxNoteLength) || null : null,
    });
  }
  if (unknown.length > 0) {
    throw new ApiError("validation_error", "Some exercises are not in the catalog", 400, {
      unknownExerciseIds: [...new Set(unknown)],
    });
  }
  if (badReps.length > 0) {
    throw new ApiError("validation_error", "Reps must be 1-50 (seconds 5-300 for timed lifts)", 400, {
      invalidExerciseIds: [...new Set(badReps)],
    });
  }
  return out;
};

/** Catalog-hydrated response row. A lift the catalog dropped keeps its snapshot and `missing`. */
export const toExerciseResponse = (row: StoredTemplateExercise, entry: LibraryExercise | null = libraryEntry(row.exerciseId)): TemplateExercise => ({
  id: row.id,
  exerciseId: row.exerciseId,
  name: entry?.name ?? row.name,
  sets: row.sets,
  repsMin: row.repsMin,
  repsMax: row.repsMax,
  restSec: row.restSec,
  note: row.note,
  scoring: entry?.scoring ?? "reps",
  primaryMuscle: entry ? ((primaryMuscles(entry)[0] ?? null) as MuscleId | null) : null,
  missing: !entry,
});

const ms = (d: Date | null): number | null => (d ? d.getTime() : null);

export const toTemplateResponse = (row: TemplateRow): WorkoutTemplate => {
  const stored = parseStored(row.exercisesJson);
  return {
    id: row.id,
    name: row.name,
    source: row.source as TemplateSource,
    exercises: stored.map((r) => toExerciseResponse(r)),
    exerciseCount: row.exerciseCount,
    estimatedMin: estimateTemplateMinutes(stored),
    version: row.version,
    timesUsed: row.timesUsed,
    lastUsedAt: ms(row.lastUsedAt),
    createdAt: row.createdAt.getTime(),
    updatedAt: row.updatedAt.getTime(),
  };
};
