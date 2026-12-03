import type { z } from "zod";

import type { PlanWorkoutSchema } from "./plans";

/** Pure helpers shared by the API (estimatedMin) and the app (HUD start). AMI-236. */

type PlanWorkoutShape = z.infer<typeof PlanWorkoutSchema>;

type TemplateRow = {
  id: string;
  exerciseId: string;
  name: string;
  sets: number;
  repsMin: number;
  repsMax: number;
  restSec: number;
  note: string | null;
  scoring: string;
};

/** Seconds of work per set used for the time estimate. */
const WORK_SEC_PER_SET = 40;

/** Σ sets × (40 s + rest) / 60, rounded to 5 min (min 5). */
export const estimateTemplateMinutes = (rows: readonly Pick<TemplateRow, "sets" | "restSec">[]): number => {
  const sec = rows.reduce((sum, r) => sum + r.sets * (WORK_SEC_PER_SET + r.restSec), 0);
  return Math.max(5, Math.round(sec / 60 / 5) * 5);
};

/** "8-12", "8", or "30-45s" for time lifts (reps mean seconds there). */
export const templateTargetReps = (r: Pick<TemplateRow, "repsMin" | "repsMax" | "scoring">): string => {
  const base = r.repsMin === r.repsMax ? `${r.repsMin}` : `${r.repsMin}-${r.repsMax}`;
  return r.scoring === "time" ? `${base}s` : base;
};

/** HUD id of a template workout: `tpl:<templateId>`. */
export const TEMPLATE_WORKOUT_PREFIX = "tpl:";

/** Map a template to the `PlanWorkout` shape the live-workout HUD already takes. */
export const templateToPlanWorkout = (t: {
  id: string;
  name: string;
  exercises: readonly TemplateRow[];
}): PlanWorkoutShape => ({
  id: `${TEMPLATE_WORKOUT_PREFIX}${t.id}`,
  title: t.name,
  durationMin: estimateTemplateMinutes(t.exercises),
  focus: null,
  calorieEst: null,
  sortOrder: 0,
  exercises: t.exercises.map((row, i) => ({
    id: row.id,
    name: row.name,
    cue: row.note,
    targetSets: row.sets,
    targetReps: templateTargetReps(row),
    restSec: row.restSec,
    sortOrder: i,
    swapGroup: null,
    canonicalId: row.exerciseId,
    muscles: [],
  })),
});
