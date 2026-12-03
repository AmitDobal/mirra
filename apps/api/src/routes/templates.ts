import {
  CreateTemplateBodySchema,
  DuplicateTemplateBodySchema,
  TemplateFromSessionBodySchema,
  UpdateTemplateBodySchema,
  type TemplateFromSessionResponse,
  type TemplateListResponse,
} from "@mirra/contracts";
import { Hono } from "hono";

import { createDb } from "../db";
import type { MirraEnv } from "../env";
import { TEMPLATE_LIMITS, templatesMaxPerUser } from "../lib/template-limits";
import { parseBody } from "../lib/validate";
import type { AuthVars } from "../middleware/auth";
import { requireAuth } from "../middleware/auth";
import { draftFromSession } from "../services/template-from-session";
import {
  clientKeyOf,
  deleteTemplate,
  duplicateTemplate,
  insertTemplate,
  listTemplates,
  loadTemplateRow,
  updateTemplate,
} from "../services/template-store";
import { parseStored, toTemplateResponse, validateExercises } from "../services/template-validate";
import { assertTemplateWrite, readTemplateBody } from "./template-http";

/**
 * AMI-236 "My workouts". Hand-made templates are free for every user (no AI, no credits).
 * Only `POST /v1/templates/ai` (routes/templates-ai.ts) is Pro. Another user's id → 404.
 */
export const templateRoutes = new Hono<{ Bindings: MirraEnv; Variables: AuthVars }>();

templateRoutes.get("/v1/templates", requireAuth, async (c) => {
  const items = await listTemplates(createDb(c.env.DB), c.get("userId"));
  const body: TemplateListResponse = {
    items,
    limits: {
      maxTemplates: templatesMaxPerUser(c.env),
      maxExercises: TEMPLATE_LIMITS.maxExercisesPerTemplate,
      maxNameLength: TEMPLATE_LIMITS.maxNameLength,
    },
  };
  return c.json(body);
});

templateRoutes.get("/v1/templates/:id", requireAuth, async (c) =>
  c.json(toTemplateResponse(await loadTemplateRow(createDb(c.env.DB), c.get("userId"), c.req.param("id")))),
);

templateRoutes.post("/v1/templates", requireAuth, async (c) => {
  await assertTemplateWrite(c);
  const body = parseBody(CreateTemplateBodySchema, await readTemplateBody(c));
  const exercises = validateExercises(body.exercises);
  const { template, replayed } = await insertTemplate(createDb(c.env.DB), {
    userId: c.get("userId"),
    name: body.name,
    source: body.source,
    exercises,
    clientKey: clientKeyOf(c.req.header("Idempotency-Key")),
    maxTemplates: templatesMaxPerUser(c.env),
  });
  return c.json(template, replayed ? 200 : 201);
});

templateRoutes.put("/v1/templates/:id", requireAuth, async (c) => {
  await assertTemplateWrite(c);
  const body = parseBody(UpdateTemplateBodySchema, await readTemplateBody(c));
  const db = createDb(c.env.DB);
  const userId = c.get("userId");
  const current = await loadTemplateRow(db, userId, c.req.param("id"));
  const exercises = validateExercises(body.exercises, parseStored(current.exercisesJson));
  return c.json(await updateTemplate(db, userId, current.id, { name: body.name, exercises, version: body.version }));
});

templateRoutes.delete("/v1/templates/:id", requireAuth, async (c) => {
  await assertTemplateWrite(c);
  await deleteTemplate(createDb(c.env.DB), c.get("userId"), c.req.param("id"));
  return c.json({ ok: true as const });
});

templateRoutes.post("/v1/templates/:id/duplicate", requireAuth, async (c) => {
  await assertTemplateWrite(c);
  const body = parseBody(DuplicateTemplateBodySchema, await readTemplateBody(c));
  const { template, replayed } = await duplicateTemplate(createDb(c.env.DB), c.get("userId"), c.req.param("id"), {
    name: body.name,
    clientKey: clientKeyOf(c.req.header("Idempotency-Key")),
    maxTemplates: templatesMaxPerUser(c.env),
  });
  return c.json(template, replayed ? 200 : 201);
});

templateRoutes.post("/v1/templates/from-session", requireAuth, async (c) => {
  await assertTemplateWrite(c);
  const body = parseBody(TemplateFromSessionBodySchema, await readTemplateBody(c));
  const db = createDb(c.env.DB);
  const userId = c.get("userId");
  const draft = await draftFromSession(db, userId, body.sessionId, body.name);
  const { template, replayed } = await insertTemplate(db, {
    userId,
    name: draft.name,
    source: "session",
    exercises: draft.exercises,
    clientKey: clientKeyOf(c.req.header("Idempotency-Key")),
    maxTemplates: templatesMaxPerUser(c.env),
  });
  const response: TemplateFromSessionResponse = { template, skipped: draft.skipped };
  return c.json(response, replayed ? 200 : 201);
});
