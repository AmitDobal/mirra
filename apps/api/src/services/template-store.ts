import type { TemplateSource, WorkoutTemplate } from "@mirra/contracts";
import { and, desc, eq } from "drizzle-orm";

import type { AppDB } from "../db";
import { workoutTemplates } from "../db/schema";
import { conflict, limitReached, notFound } from "../lib/errors";
import { newId } from "../lib/id";
import { TEMPLATE_LIMITS } from "../lib/template-limits";
import { raw } from "./credits-ledger";
import { newRowId, parseStored, toTemplateResponse, type StoredTemplateExercise, type TemplateRow } from "./template-validate";

/**
 * AMI-236 template persistence. Every query is scoped by `user_id` (another user's id → 404).
 * One row per template (exercises as JSON), so every write is a single atomic statement.
 */

export const listTemplates = async (db: AppDB, userId: string): Promise<WorkoutTemplate[]> => {
  const rows = await db
    .select()
    .from(workoutTemplates)
    .where(eq(workoutTemplates.userId, userId))
    .orderBy(desc(workoutTemplates.updatedAt), desc(workoutTemplates.id));
  return rows.map(toTemplateResponse);
};

export const loadTemplateRow = async (db: AppDB, userId: string, id: string): Promise<TemplateRow> => {
  const [row] = await db
    .select()
    .from(workoutTemplates)
    .where(and(eq(workoutTemplates.id, id), eq(workoutTemplates.userId, userId)))
    .limit(1);
  if (!row) throw notFound("Template not found");
  return row;
};

const byClientKey = async (db: AppDB, userId: string, clientKey: string): Promise<TemplateRow | null> => {
  const [row] = await db
    .select()
    .from(workoutTemplates)
    .where(and(eq(workoutTemplates.userId, userId), eq(workoutTemplates.clientKey, clientKey)))
    .limit(1);
  return row ?? null;
};

export type InsertTemplateInput = {
  userId: string;
  name: string;
  source: TemplateSource;
  exercises: StoredTemplateExercise[];
  /** Idempotency-Key of the request (trimmed, ≤200). A replay returns the existing row. */
  clientKey: string | null;
  maxTemplates: number;
};

export type InsertResult = { template: WorkoutTemplate; replayed: boolean };

export const clientKeyOf = (header: string | undefined | null): string | null => {
  const k = header?.trim();
  return k ? k.slice(0, 200) : null;
};

/**
 * Atomic capped insert: `INSERT … SELECT … WHERE (SELECT count(*)) < cap`. Two racing creates at
 * cap-1 → exactly one row. A replayed `client_key` (also when it raced) returns the first row.
 */
export const insertTemplate = async (db: AppDB, input: InsertTemplateInput): Promise<InsertResult> => {
  if (input.clientKey) {
    const existing = await byClientKey(db, input.userId, input.clientKey);
    if (existing) return { template: toTemplateResponse(existing), replayed: true };
  }
  const id = newId();
  const now = Date.now();
  const res = await raw(db)
    .prepare(
      `INSERT INTO workout_templates
         (id, user_id, name, source, exercises_json, exercise_count, version, client_key, times_used, created_at, updated_at)
       SELECT ?1, ?2, ?3, ?4, ?5, ?6, 1, ?7, 0, ?8, ?8
       WHERE (SELECT count(*) FROM workout_templates WHERE user_id = ?2) < ?9
       ON CONFLICT DO NOTHING`,
    )
    .bind(
      id,
      input.userId,
      input.name,
      input.source,
      JSON.stringify(input.exercises),
      input.exercises.length,
      input.clientKey,
      now,
      input.maxTemplates,
    )
    .run();
  if ((res.meta.changes ?? 0) === 1) {
    return { template: toTemplateResponse(await loadTemplateRow(db, input.userId, id)), replayed: false };
  }
  if (input.clientKey) {
    const raced = await byClientKey(db, input.userId, input.clientKey);
    if (raced) return { template: toTemplateResponse(raced), replayed: true };
  }
  throw limitReached("templates", input.maxTemplates, `You can save up to ${input.maxTemplates} workouts. Delete one to add another.`);
};

/** Full replace guarded by `version` (optimistic concurrency across devices). */
export const updateTemplate = async (
  db: AppDB,
  userId: string,
  id: string,
  input: { name: string; exercises: StoredTemplateExercise[]; version: number },
): Promise<WorkoutTemplate> => {
  const res = await raw(db)
    .prepare(
      `UPDATE workout_templates
         SET name = ?3, exercises_json = ?4, exercise_count = ?5, version = version + 1, updated_at = ?6
       WHERE id = ?1 AND user_id = ?2 AND version = ?7`,
    )
    .bind(id, userId, input.name, JSON.stringify(input.exercises), input.exercises.length, Date.now(), input.version)
    .run();
  if ((res.meta.changes ?? 0) === 0) {
    await loadTemplateRow(db, userId, id); // 404 when it is gone or not owned
    throw conflict("This workout changed on another device. Reload it and try again.");
  }
  return toTemplateResponse(await loadTemplateRow(db, userId, id));
};

/** Sessions keep their title; `template_id` is set NULL by the FK. A repeat delete is 404. */
export const deleteTemplate = async (db: AppDB, userId: string, id: string): Promise<void> => {
  const res = await raw(db)
    .prepare("DELETE FROM workout_templates WHERE id = ?1 AND user_id = ?2")
    .bind(id, userId)
    .run();
  if ((res.meta.changes ?? 0) === 0) throw notFound("Template not found");
};

const COPY_SUFFIX = " (copy)";

/** "<name> (copy)", trimmed so the whole name stays ≤ 60. */
export const copyName = (name: string): string =>
  `${name.slice(0, TEMPLATE_LIMITS.maxNameLength - COPY_SUFFIX.length).trimEnd()}${COPY_SUFFIX}`;

export const duplicateTemplate = async (
  db: AppDB,
  userId: string,
  id: string,
  opts: { name?: string; clientKey: string | null; maxTemplates: number },
): Promise<InsertResult> => {
  const src = await loadTemplateRow(db, userId, id);
  const exercises = parseStored(src.exercisesJson).map((r) => ({ ...r, id: newRowId() }));
  return insertTemplate(db, {
    userId,
    name: opts.name ?? copyName(src.name),
    source: src.source as TemplateSource,
    exercises,
    clientKey: opts.clientKey,
    maxTemplates: opts.maxTemplates,
  });
};

/** Admin + tests: how many templates a user holds. */
export const countTemplates = async (db: AppDB, userId: string): Promise<number> => {
  const row = await raw(db)
    .prepare("SELECT count(*) AS n FROM workout_templates WHERE user_id = ?1")
    .bind(userId)
    .first<{ n: number }>();
  return Number(row?.n ?? 0);
};
