import { AiTemplateBodySchema, type AiTemplateResponse } from "@mirra/contracts";
import { Hono } from "hono";

import { createDb } from "../db";
import type { MirraEnv } from "../env";
import { requireAiAccess } from "../lib/entitlement";
import { parseBody } from "../lib/validate";
import type { AuthVars } from "../middleware/auth";
import { requireAuth } from "../middleware/auth";
import { withAiDedupe } from "../services/ai-dedupe";
import { draftTemplateWithCredits, resolveTemplateInput } from "../services/template-draft";
import { readTemplateBody } from "./template-http";

export const templateAiRoutes = new Hono<{ Bindings: MirraEnv; Variables: AuthVars }>();

/**
 * AMI-236 §7: AI template DRAFT (nothing saved; the user saves with `POST /v1/templates`).
 * Gate order: auth → Pro (`403 pro_required`, before any parse or provider call) → Zod →
 * dedupe (Idempotency-Key, else body hash + prefs state) → credits (`template_gen`, 2) → generator.
 */
templateAiRoutes.post("/v1/templates/ai", requireAuth, async (c) => {
  const db = createDb(c.env.DB);
  const userId = c.get("userId");
  await requireAiAccess(db, userId, "template_gen");
  const body = parseBody(AiTemplateBodySchema, await readTemplateBody(c));
  const forceHeuristic = c.req.header("x-mirra-ai-mode")?.toLowerCase() === "heuristic";
  const { input, stateToken } = await resolveTemplateInput(db, userId, body);
  const dedupe = { userId, feature: "template_gen", idempotencyKey: c.req.header("Idempotency-Key"), body, stateToken };
  const response: AiTemplateResponse = await withAiDedupe(db, dedupe, () =>
    draftTemplateWithCredits({ env: c.env, db, userId }, input, { forceHeuristic }),
  );
  return c.json(response);
});
