import { ExerciseListResponseSchema, type ExerciseListResponse } from "@mirra/contracts";

import type { MuscleId } from "@/features/anatomy/muscle-ids";

import { apiFetch } from "./client";

export type ExerciseListParams = {
  readonly query?: string;
  /** Muscle or group ids (any-of). */
  readonly muscle?: readonly string[];
  /** Library equipment ids (any-of). */
  readonly equipment?: readonly string[];
  readonly cursor?: string | null;
  readonly limit?: number;
};

/** AMI-200 `GET /v1/exercises`: server-side search + filters, cursor pages. Validated with zod. */
export const listExercises = async (
  params: ExerciseListParams,
  signal?: AbortSignal,
): Promise<ExerciseListResponse> => {
  const raw = await apiFetch<unknown>("/v1/exercises", {
    signal,
    quiet: true,
    query: {
      query: params.query?.trim() || undefined,
      muscle: params.muscle?.length ? params.muscle.join(",") : undefined,
      equipment: params.equipment?.length ? params.equipment.join(",") : undefined,
      cursor: params.cursor ?? undefined,
      limit: params.limit ?? 20,
    },
  });
  return ExerciseListResponseSchema.parse(raw);
};

/** Mirrors contracts `ExerciseMuscleSchema` (muscles.ts). */
export type ExerciseMuscle = {
  readonly id: MuscleId;
  readonly pct: number;
  readonly role: "primary" | "secondary";
};

export type ExerciseScoring = "load" | "bodyweight" | "reps" | "time";

/** Mirrors contracts `LibraryExerciseResponseSchema` (`GET /v1/exercises/:canonicalId`). */
export type LibraryExercise = {
  readonly canonicalId: string;
  readonly name: string;
  readonly aliases: readonly string[];
  readonly equipment: readonly string[];
  readonly pattern: "push" | "pull" | "legs" | "core";
  readonly muscles: readonly ExerciseMuscle[];
  readonly scoring: ExerciseScoring;
  readonly bwFactor: number | null;
  readonly ranked: boolean;
  /** AMI-183: logged load is one dumbbell (per hand). Absent on older servers. */
  readonly loadPerHand?: boolean;
  readonly source: "library" | "ai" | "heuristic";
  /** AMI-200 metadata (library entries on new servers). */
  readonly movement?: ExerciseListResponse["items"][number]["movement"];
  readonly level?: "beginner" | "intermediate" | "advanced";
  readonly bodyweight?: boolean;
  readonly cue?: string;
};

/** Library entries never change inside a session: cache the promise per id. */
const cache = new Map<string, Promise<LibraryExercise>>();

export const getLibraryExercise = (canonicalId: string): Promise<LibraryExercise> => {
  const hit = cache.get(canonicalId);
  if (hit) return hit;
  const req = apiFetch<LibraryExercise>(`/v1/exercises/${encodeURIComponent(canonicalId)}`);
  cache.set(canonicalId, req);
  req.catch(() => cache.delete(canonicalId));
  return req;
};
