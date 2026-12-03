import { and, eq, inArray } from "drizzle-orm";

import type { AppDB } from "../db";
import { setLogs, workoutExercises, workoutSessions, workouts, workoutTemplates } from "../db/schema";
import { badRequest, notFound } from "../lib/errors";
import { isTagId, libraryEntry, matchExerciseName, normalize } from "../lib/exercise-library";
import { TEMPLATE_LIMITS } from "../lib/template-limits";
import { cleanText, clampRow, newRowId, parseStored, type StoredTemplateExercise } from "./template-validate";
import { userTz } from "./user-day";

/**
 * AMI-236 §6: turn a finished session into template rows. Completed sets are grouped by
 * `canonical_id ?? normalized name` in first-logged order. Catalog lifts only: `tag:*` ids and
 * names with no catalog match land in `skipped`.
 */

type SetRow = { exerciseId: string | null; exerciseName: string; canonicalId: string | null; reps: number | null; loggedAt: Date };
type Prescription = { repsMin: number; repsMax: number; restSec: number };

/** "8-12" → [8,12], "8" → [8,8], "30-45s" → [30,45]. Null when nothing numeric. */
export const parseTargetReps = (text: string): [number, number] | null => {
  const nums = (text.match(/\d+/g) ?? []).map(Number).filter((n) => n > 0);
  if (nums.length === 0) return null;
  const lo = nums[0]!;
  const hi = nums[1] ?? lo;
  return [Math.min(lo, hi), Math.max(lo, hi)];
};

const fallbackName = (startedAt: Date, tz: string): string => {
  try {
    const label = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: tz }).format(startedAt);
    return `Workout ${label.replace(",", "")}`;
  } catch {
    return `Workout ${startedAt.toISOString().slice(0, 10)}`;
  }
};

export type FromSessionDraft = { name: string; exercises: StoredTemplateExercise[]; skipped: string[] };

export const draftFromSession = async (
  db: AppDB,
  userId: string,
  sessionId: string,
  name?: string,
): Promise<FromSessionDraft> => {
  const [session] = await db
    .select({ s: workoutSessions, workoutTitle: workouts.title })
    .from(workoutSessions)
    .leftJoin(workouts, eq(workoutSessions.workoutId, workouts.id))
    .where(and(eq(workoutSessions.id, sessionId), eq(workoutSessions.userId, userId)))
    .limit(1);
  if (!session) throw notFound("Session not found");
  if (!session.s.endedAt) throw badRequest("Finish the workout first");

  const sets: SetRow[] = await db
    .select({
      exerciseId: setLogs.exerciseId,
      exerciseName: setLogs.exerciseName,
      canonicalId: setLogs.canonicalId,
      reps: setLogs.reps,
      loggedAt: setLogs.loggedAt,
    })
    .from(setLogs)
    .where(and(eq(setLogs.sessionId, sessionId), eq(setLogs.completed, true)))
    .orderBy(setLogs.loggedAt, setLogs.setIndex);

  const prescriptions = await loadPrescriptions(db, userId, session.s.templateId, sets);

  const groups = new Map<string, SetRow[]>();
  for (const row of sets) {
    const key = row.canonicalId ?? `n:${normalize(row.exerciseName)}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }

  const exercises: StoredTemplateExercise[] = [];
  const skipped: string[] = [];
  for (const rows of groups.values()) {
    const first = rows[0]!;
    const exerciseId = resolveId(first);
    const entry = exerciseId ? libraryEntry(exerciseId) : null;
    if (!entry) {
      if (!skipped.includes(first.exerciseName)) skipped.push(first.exerciseName);
      continue;
    }
    if (exercises.length >= TEMPLATE_LIMITS.maxExercisesPerTemplate) {
      skipped.push(entry.name);
      continue;
    }
    const planned = rows.map((r) => (r.exerciseId ? prescriptions.get(r.exerciseId) : undefined)).find(Boolean);
    const reps = rows.map((r) => r.reps ?? 0).filter((n) => n > 0);
    const base = planned ?? {
      repsMin: reps.length ? Math.min(...reps) : 8,
      repsMax: reps.length ? Math.max(...reps) : 12,
      restSec: TEMPLATE_LIMITS.defaultRestSec,
    };
    exercises.push({
      id: newRowId(),
      exerciseId: entry.id,
      name: entry.name,
      note: null,
      ...clampRow({ exerciseId: entry.id, sets: rows.length, note: null, ...base }, entry.scoring),
    });
  }
  if (exercises.length === 0) throw badRequest("Nothing in this workout can be saved as a template");

  const fallback = session.s.title ?? session.workoutTitle ?? fallbackName(session.s.startedAt, await userTz(db, userId));
  return {
    name: name ?? (cleanText(fallback, TEMPLATE_LIMITS.maxNameLength) || "Workout"),
    exercises,
    skipped,
  };
};

/** Library id: a catalog `canonical_id`, else a name match. `tag:*` never (catalog only). */
const resolveId = (row: SetRow): string | null => {
  if (row.canonicalId && isTagId(row.canonicalId)) return null;
  if (row.canonicalId && libraryEntry(row.canonicalId)) return row.canonicalId;
  return matchExerciseName(row.exerciseName)?.entry.id ?? null;
};

/**
 * Planned reps / rest per logged `exercise_id`: plan rows (`workout_exercises`) and, for a
 * template session whose template still exists, that template's rows.
 */
const loadPrescriptions = async (
  db: AppDB,
  userId: string,
  templateId: string | null,
  sets: readonly SetRow[],
): Promise<Map<string, Prescription>> => {
  const out = new Map<string, Prescription>();
  const ids = [...new Set(sets.map((s) => s.exerciseId).filter((x): x is string => !!x))];
  if (ids.length === 0) return out;
  const planRows = await db
    .select({ id: workoutExercises.id, targetReps: workoutExercises.targetReps, restSec: workoutExercises.restSec })
    .from(workoutExercises)
    .where(inArray(workoutExercises.id, ids.slice(0, 90)));
  for (const r of planRows) {
    const range = parseTargetReps(r.targetReps);
    if (range) out.set(r.id, { repsMin: range[0], repsMax: range[1], restSec: r.restSec ?? TEMPLATE_LIMITS.defaultRestSec });
  }
  if (templateId) {
    const [tpl] = await db
      .select({ json: workoutTemplates.exercisesJson })
      .from(workoutTemplates)
      .where(and(eq(workoutTemplates.id, templateId), eq(workoutTemplates.userId, userId)))
      .limit(1);
    for (const r of tpl ? parseStored(tpl.json) : []) {
      out.set(r.id, { repsMin: r.repsMin, repsMax: r.repsMax, restSec: r.restSec });
    }
  }
  return out;
};
