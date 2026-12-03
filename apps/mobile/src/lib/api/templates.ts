import type {
  AiTemplateBody,
  AiTemplateResponse,
  CoachChatAction,
  CreateTemplateBody,
  TemplateDraft,
  TemplateFromSessionResponse,
  TemplateListResponse,
  UpdateTemplateBody,
  WorkoutSessionResponse,
  WorkoutTemplate,
} from "@mirra/contracts";

import { apiFetch } from "./client";

/**
 * AMI-236 "My workouts" API (contracts: packages/contracts/src/templates.ts).
 * Hand-made templates are free. `generateTemplateDraft` is Pro (free → 403 `pro_required`, open
 * the paywall) and costs 2 credits; call it only from an explicit tap, never on mount / focus.
 * Errors: `409 limit_reached` (`kind: "templates"`) at the cap, `409 conflict` on a stale
 * `version` (refetch), `404` for a deleted template (treat a repeat delete as done).
 */

export type {
  AiTemplateBody,
  AiTemplateResponse,
  CoachChatAction,
  CreateTemplateBody,
  TemplateDraft,
  TemplateFromSessionResponse,
  TemplateListResponse,
  UpdateTemplateBody,
  WorkoutTemplate,
};

const path = (id: string) => `/v1/templates/${encodeURIComponent(id)}`;

/** One key per user tap (`tpl-ai:<uuid>` for AI) so a retry never double-creates or double-charges. */
export const newTemplateKey = (prefix = "tpl"): string =>
  `${prefix}:${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export const listTemplates = () => apiFetch<TemplateListResponse>("/v1/templates");

export const getTemplate = (id: string) => apiFetch<WorkoutTemplate>(path(id));

export const createTemplate = (body: CreateTemplateBody, idempotencyKey = newTemplateKey()) =>
  apiFetch<WorkoutTemplate>("/v1/templates", { method: "POST", body, idempotencyKey });

/** Full replace; send the `version` the editor loaded. */
export const updateTemplate = (id: string, body: UpdateTemplateBody) =>
  apiFetch<WorkoutTemplate>(path(id), { method: "PUT", body });

export const deleteTemplate = (id: string) => apiFetch<{ ok: true }>(path(id), { method: "DELETE" });

export const duplicateTemplate = (id: string, name?: string, idempotencyKey = newTemplateKey()) =>
  apiFetch<WorkoutTemplate>(`${path(id)}/duplicate`, { method: "POST", body: name ? { name } : {}, idempotencyKey });

/** Workout complete → "Save as template". Only for API session ids (hide for local-only sessions). */
export const saveSessionAsTemplate = (sessionId: string, name?: string, idempotencyKey = newTemplateKey()) =>
  apiFetch<TemplateFromSessionResponse>("/v1/templates/from-session", {
    method: "POST",
    body: name ? { sessionId, name } : { sessionId },
    idempotencyKey,
  });

/** AI draft (nothing saved). Save with `createTemplate({ ...draft fields, source: "ai" })`. */
export const generateTemplateDraft = (body: AiTemplateBody, idempotencyKey = newTemplateKey("tpl-ai")) =>
  apiFetch<AiTemplateResponse>("/v1/templates/ai", { method: "POST", body, idempotencyKey });

/** Start a live workout from a template (map it with `templateToPlanWorkout` for the HUD). */
export const startTemplateSession = (templateId: string, signal?: AbortSignal) =>
  apiFetch<WorkoutSessionResponse>("/v1/workouts/sessions", { method: "POST", body: { templateId }, signal });

/** Draft (AI route or chat `template_draft` action) → create body. */
export const draftToCreateBody = (draft: TemplateDraft, name = draft.name): CreateTemplateBody => ({
  name,
  source: "ai",
  exercises: draft.exercises.map((e) => ({
    exerciseId: e.exerciseId,
    sets: e.sets,
    repsMin: e.repsMin,
    repsMax: e.repsMax,
    restSec: e.restSec,
    note: e.note,
  })),
});
