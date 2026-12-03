/**
 * What a live workout opens its session against (AMI-237). A plan workout sends `workoutId`;
 * a workout from My workouts (HUD id `tpl:<id>`, see contracts `templateToPlanWorkout`) sends
 * `templateId`, and its offline SQLite session has no plan workout. Pure: node tests import it.
 */
export const TEMPLATE_WORKOUT_PREFIX = "tpl:";

export type SessionTarget = { readonly workoutId: string } | { readonly templateId: string };

export const sessionTarget = (hudWorkoutId: string): SessionTarget =>
  hudWorkoutId.startsWith(TEMPLATE_WORKOUT_PREFIX) && hudWorkoutId.length > TEMPLATE_WORKOUT_PREFIX.length
    ? { templateId: hudWorkoutId.slice(TEMPLATE_WORKOUT_PREFIX.length) }
    : { workoutId: hudWorkoutId };

/** Local SQLite session: template sessions carry no plan workout id. */
export const localWorkoutId = (target: SessionTarget): string | null =>
  "workoutId" in target ? target.workoutId : null;

type LiveView = {
  readonly sessionId: string | null;
  readonly sessionSource: string;
  readonly finished: boolean;
};

/** A workout is open right now (HUD live or its session still opening) and not finished. */
export const hasLiveSession = (s: LiveView): boolean =>
  (Boolean(s.sessionId) || s.sessionSource === "pending") && !s.finished;
