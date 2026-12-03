import type { CreateWorkoutSessionBody, WorkoutSessionResponse } from "@mirra/contracts";
import { and, eq, sql } from "drizzle-orm";

import type { AppDB } from "../db";
import { workoutSessions, workouts, workoutTemplates } from "../db/schema";
import { badRequest, notFound } from "../lib/errors";
import { newId } from "../lib/id";
import { loadCurrentPlan } from "./plan-loaders";
import { loadTemplateRow } from "./template-store";
import { toSessionResponse } from "./workout-complete";

/**
 * `POST /v1/workouts/sessions`: `{ workoutId }` (plan workout, unchanged for old builds) or
 * AMI-236 `{ templateId }`. A template session is an extra session: the plan is never written;
 * any completed session marks the day done (attendance, streaks are day-level).
 */
export const startWorkoutSession = async (
  db: AppDB,
  userId: string,
  body: CreateWorkoutSessionBody,
): Promise<WorkoutSessionResponse> => {
  const id = newId();
  const now = new Date();
  if (body.templateId) {
    const tpl = await loadTemplateRow(db, userId, body.templateId); // 404 when not owned
    const row = { id, userId, workoutId: null, templateId: tpl.id, title: tpl.name, startedAt: now };
    await db.batch([
      db.insert(workoutSessions).values(row),
      db
        .update(workoutTemplates)
        .set({ timesUsed: sql`${workoutTemplates.timesUsed} + 1`, lastUsedAt: now })
        .where(and(eq(workoutTemplates.id, tpl.id), eq(workoutTemplates.userId, userId))),
    ]);
    return toSessionResponse({ ...row, endedAt: null, rpe: null, notes: null, totalsJson: null });
  }

  const workoutId = body.workoutId!;
  const current = await loadCurrentPlan(db, userId);
  if (!current.workouts.some((w) => w.id === workoutId)) {
    const [row] = await db.select({ id: workouts.id }).from(workouts).where(eq(workouts.id, workoutId)).limit(1);
    if (!row) throw notFound("Workout not found");
    throw badRequest("Workout not on your current plan");
  }
  await db.insert(workoutSessions).values({ id, userId, workoutId, startedAt: now });
  return toSessionResponse({
    id,
    userId,
    workoutId,
    startedAt: now,
    endedAt: null,
    rpe: null,
    notes: null,
    totalsJson: null,
    templateId: null,
    title: null,
  });
};
