/**
 * My workouts: lines, tags and the start guard (AMI-237). Pure: node tests import it.
 */
import { templateToPlanWorkout, type TemplateDraft, type TemplateExercise, type WorkoutTemplate } from "@mirra/contracts";

import { ASK, MY_WORKOUTS } from "@/content/templates";

type RowDose = Pick<TemplateExercise, "sets" | "repsMin" | "repsMax" | "restSec" | "scoring">;

const range = (min: number, max: number): string => (min === max ? `${min}` : `${min} to ${max}`);

/** `3 sets · 8 to 12 reps · rest 90 s`; timed lifts read `30 to 45 s`. */
export const rowLine = (r: RowDose): string => {
  const sets = `${r.sets} ${r.sets === 1 ? "set" : "sets"}`;
  const work = r.scoring === "time" ? `${range(r.repsMin, r.repsMax)} s` : `${range(r.repsMin, r.repsMax)} reps`;
  return r.restSec > 0 ? `${sets} · ${work} · rest ${r.restSec} s` : `${sets} · ${work}`;
};

/** `6 exercises · about 45 min`. */
export const cardLine = (t: { readonly exerciseCount: number; readonly estimatedMin: number }): string =>
  `${t.exerciseCount} ${t.exerciseCount === 1 ? "exercise" : "exercises"} · about ${t.estimatedMin} min`;

/** Only AI workouts carry a tag in the list (spec §6.2). */
export const sourceTag = (source: WorkoutTemplate["source"]): string | null =>
  source === "ai" ? MY_WORKOUTS.voltMade : null;

export const missingCount = (rows: readonly Pick<TemplateExercise, "missing">[]): number =>
  rows.filter((r) => r.missing).length;

type LiveState = { readonly sessionId: string | null; readonly sessionSource: string; readonly finished: boolean };

export type StartCheck =
  /** A workout is already open: offer `Resume`. */
  | { readonly kind: "live" }
  /** Every lift left the library: nothing to run. */
  | { readonly kind: "empty" }
  | { readonly kind: "ok"; readonly workout: ReturnType<typeof templateToPlanWorkout>; readonly skipped: number };

/**
 * Start guard: one live workout at a time, and lifts that left the library are skipped (the
 * HUD gets the rest). The HUD id is `tpl:<id>`, which opens the session with `templateId`.
 */
export const startCheck = (t: Pick<WorkoutTemplate, "id" | "name" | "exercises">, live: LiveState): StartCheck => {
  if ((Boolean(live.sessionId) || live.sessionSource === "pending") && !live.finished) return { kind: "live" };
  const rows = t.exercises.filter((r) => !r.missing);
  if (rows.length === 0) return { kind: "empty" };
  return {
    kind: "ok",
    workout: templateToPlanWorkout({ id: t.id, name: t.name, exercises: rows }),
    skipped: t.exercises.length - rows.length,
  };
};

/** At the cap: `New workout`, duplicate and save-from-session show the limit line, no request. */
export const atCap = (count: number, maxTemplates: number): boolean => maxTemplates > 0 && count >= maxTemplates;

/** Free accounts never send the AI request: the tap opens the Pro sheet. */
export const askVoltGate = (isPro: boolean): "open" | "paywall" => (isPro ? "open" : "paywall");

export type DraftLabels = {
  /** `Volt made` only when a model wrote it. */
  readonly tag: string | null;
  /** Honest fallback line + swapped-lift note. */
  readonly notes: readonly string[];
};

export const draftLabels = (generator: "openai" | "heuristic", adjusted: number): DraftLabels => ({
  tag: generator === "openai" ? MY_WORKOUTS.voltMade : null,
  notes: [
    ...(generator === "heuristic" ? [ASK.heuristic] : []),
    ...(generator === "openai" && adjusted > 0 ? [ASK.adjusted(adjusted)] : []),
  ],
});

/** A draft the card can show and save: it needs a name and at least one lift. */
export const draftUsable = (draft: TemplateDraft | null | undefined): draft is TemplateDraft =>
  Boolean(draft && draft.name.trim() && draft.exercises.length > 0);

/** `Save as my workout` needs a server session (or one still opening) with at least one logged lift. */
export const canSaveSession = (sessionSource: string, movesLogged: number): boolean =>
  movesLogged > 0 && (sessionSource === "api" || sessionSource === "pending");

/** Prefill for the save sheet: the session title, or empty when the session had no plan title. */
export const sessionName = (workoutTitle: string | null | undefined): string => {
  const t = (workoutTitle ?? "").trim();
  return /^no workout/i.test(t) ? "" : t;
};

/** Newest first, as the server sorts (`updatedAt` desc). */
export const sortTemplates = <T extends { readonly updatedAt: number }>(items: readonly T[]): T[] =>
  [...items].sort((a, b) => b.updatedAt - a.updatedAt);
