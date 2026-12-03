import type { AppDB } from "../db";
import { raw } from "./credits-ledger";

/**
 * AMI-231: state tokens for `withAiDedupe` body-hash keys. The same request body after the plan
 * changed is a new question, so it must not replay the answer stored for the old plan.
 * Read-only fingerprints (ids + edit stamps); the dedupe layer hashes them.
 */

type DayRow = { id: string; source: string; r: number | null };
type ItemRow = { id: string; status: string; title: string; kcal: number; u: number };

/** Meal-plan day: items (id, status, title, kcal, updated_at) + rebalance stamp. */
export const mealDayStateToken = async (
  db: AppDB,
  userId: string,
  where: { readonly dayId: string } | { readonly date: string },
): Promise<string> => {
  const d1 = raw(db);
  const day =
    "dayId" in where
      ? await d1
          .prepare("SELECT id, source, rebalanced_at AS r FROM meal_plan_days WHERE id = ?1 AND user_id = ?2")
          .bind(where.dayId, userId)
          .first<DayRow>()
      : await d1
          .prepare("SELECT id, source, rebalanced_at AS r FROM meal_plan_days WHERE user_id = ?1 AND local_date = ?2")
          .bind(userId, where.date)
          .first<DayRow>();
  if (!day) return "meal:none";
  const items = await d1
    .prepare("SELECT id, status, title, kcal, updated_at AS u FROM meal_plan_items WHERE day_id = ?1 ORDER BY id")
    .bind(day.id)
    .all<ItemRow>();
  const rows = (items.results ?? []).map((i) => `${i.id},${i.status},${i.title},${i.kcal},${i.u}`);
  return `meal:${day.id}:${day.source}:${day.r ?? 0}:${rows.join("|")}`;
};

type PlanRow = { id: string; version: number; source: string };
type ExRow = { id: string; name: string; s: number; r: string; o: number };
type PlanDayRow = { id: string; kind: string; w: string | null };

/** Current workout plan: id + version + in-place edits (exercises, day moves) + prefs stamp. */
export const workoutPlanStateToken = async (db: AppDB, userId: string): Promise<string> => {
  const d1 = raw(db);
  const prefs = await d1.prepare("SELECT updated_at AS u FROM preferences WHERE user_id = ?1").bind(userId).first<{ u: number }>();
  const plan = await d1
    .prepare("SELECT id, version, source FROM plans WHERE user_id = ?1 AND status = 'ready' ORDER BY version DESC LIMIT 1")
    .bind(userId)
    .first<PlanRow>();
  if (!plan) return `plan:none:${prefs?.u ?? 0}`;
  const ex = await d1
    .prepare(
      `SELECT we.id, we.name, we.target_sets AS s, we.target_reps AS r, we.sort_order AS o
       FROM workout_exercises we JOIN workouts w ON w.id = we.workout_id WHERE w.plan_id = ?1 ORDER BY we.id`,
    )
    .bind(plan.id)
    .all<ExRow>();
  const days = await d1
    .prepare("SELECT id, kind, workout_id AS w FROM plan_days WHERE plan_id = ?1 ORDER BY id")
    .bind(plan.id)
    .all<PlanDayRow>();
  const exPart = (ex.results ?? []).map((e) => `${e.id},${e.name},${e.s},${e.r},${e.o}`).join("|");
  const dayPart = (days.results ?? []).map((d) => `${d.id},${d.kind},${d.w ?? ""}`).join("|");
  return `plan:${plan.id}:${plan.version}:${plan.source}:${prefs?.u ?? 0}:${exPart}:${dayPart}`;
};
