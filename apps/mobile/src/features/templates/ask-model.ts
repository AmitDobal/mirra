/**
 * Ask Volt for a workout (AMI-237): the request body and what an error means. Pure: node tests
 * import it. The AI call itself happens only from the `Build it` / `Try again` taps.
 */
import type { AiTemplateBody, CreateTemplateBody, TemplateDraft, TemplateFocus, TemplateGoal } from "@mirra/contracts";

import { ASK } from "@/content/templates";

export type AskForm = {
  readonly focus: TemplateFocus | null;
  readonly minutes: number | null;
  readonly goal: TemplateGoal | null;
  readonly days: number | null;
  readonly note: string;
};

export const EMPTY_ASK: AskForm = { focus: null, minutes: null, goal: null, days: null, note: "" };

export const ASK_NOTE_MAX = 200;

/** Only what the user picked is sent; the server fills the rest from their preferences. */
export const askBody = (f: AskForm): AiTemplateBody => {
  const request = f.note.trim().slice(0, ASK_NOTE_MAX);
  return {
    ...(f.focus ? { focus: [f.focus] } : {}),
    ...(f.minutes ? { durationMin: f.minutes } : {}),
    ...(f.goal ? { goal: f.goal } : {}),
    ...(f.days ? { daysPerWeek: f.days } : {}),
    ...(request ? { request } : {}),
  };
};

const statusOf = (err: unknown): number | null => {
  const s = err && typeof err === "object" ? (err as { status?: unknown }).status : undefined;
  return typeof s === "number" ? s : null;
};

/** 409 = the first tap is still running (server dedupe); 429 = daily cap; else a plain retry. */
export const askErrorLine = (err: unknown): string => {
  const status = statusOf(err);
  if (status === 409) return ASK.busy;
  if (status === 429) return ASK.limit;
  return ASK.failed;
};

/**
 * Draft → create body. `source: "ai"` (the `Volt made` tag) only when a model wrote it; the
 * rules-based fallback is saved as a plain workout so the list never claims AI made it.
 */
export const draftCreateBody = (draft: TemplateDraft, generator: "openai" | "heuristic"): CreateTemplateBody => ({
  name: draft.name.trim(),
  source: generator === "openai" ? "ai" : "manual",
  exercises: draft.exercises.map((e) => ({
    exerciseId: e.exerciseId,
    sets: e.sets,
    repsMin: e.repsMin,
    repsMax: e.repsMax,
    restSec: e.restSec,
    note: e.note,
  })),
});
