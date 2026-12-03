import {
  CreateMealPlanItemBodySchema,
  type DeleteMealPlanItemResponse,
  GenerateMealPlanBodySchema,
  type GetTodayMealPlanResponse,
  LogPlannedMealBodySchema,
  PatchMealPlanItemBodySchema,
  type LogPlannedMealResponse,
  RebalanceBodySchema,
  SwapBodySchema,
} from "@mirra/contracts";
import { Hono } from "hono";

import { createDb } from "../db";
import type { MirraEnv } from "../env";
import { requireAiAccess } from "../lib/entitlement";
import { parseBody } from "../lib/validate";
import type { AuthVars } from "../middleware/auth";
import { requireAuth } from "../middleware/auth";
import {
  generatePlan,
  getTodayPlan,
  logPlannedMeal,
  type MealPlanCtx,
  rebalancePlan,
  swapPlannedMeal,
  wantsAiMealPlan,
} from "../services/meal-plan";
import { withAiDedupe } from "../services/ai-dedupe";
import { mealDayStateToken } from "../services/ai-state-token";
import { createPlannedItem, deletePlannedItem, updatePlannedItem } from "../services/meal-plan-items";
import { dateOrUserToday } from "../services/user-day";

export const mealPlanRoutes = new Hono<{
  Bindings: MirraEnv;
  Variables: AuthVars;
}>();

type RouteCtx = { env: MirraEnv; get: (key: "userId") => string };
const ctxOf = (c: RouteCtx): MealPlanCtx => ({
  env: c.env,
  db: createDb(c.env.DB),
  userId: c.get("userId"),
});

/** Tolerate empty bodies on POST endpoints whose body is all-optional. */
const readJson = async (req: Request): Promise<unknown> => req.json().catch(() => ({}));

mealPlanRoutes.post("/v1/meal-plan/generate", requireAuth, async (c) => {
  const body = parseBody(GenerateMealPlanBodySchema, await readJson(c.req.raw));
  const ctx = ctxOf(c);
  // AMI-224: default = deterministic plan (any user, no AI). `ai` / `force` = a tap → Pro + dedupe.
  if (!wantsAiMealPlan(body)) return c.json(await generatePlan(ctx, body));
  await requireAiAccess(ctx.db, ctx.userId, "meal_plan");
  const date = await dateOrUserToday(ctx.db, ctx.userId, body.date);
  const stateToken = await mealDayStateToken(ctx.db, ctx.userId, { date });
  const dedupe = { userId: ctx.userId, feature: "meal_plan", idempotencyKey: c.req.header("Idempotency-Key"), body, stateToken };
  return c.json(await withAiDedupe(ctx.db, dedupe, () => generatePlan(ctx, body)));
});

mealPlanRoutes.get("/v1/meal-plan/today", requireAuth, async (c) => {
  const ctx = ctxOf(c);
  const date = await dateOrUserToday(ctx.db, ctx.userId, c.req.query("date"));
  const response: GetTodayMealPlanResponse = {
    plan: await getTodayPlan(ctx, date),
  };
  return c.json(response);
});

mealPlanRoutes.post("/v1/meal-plan/:id/log", requireAuth, async (c) => {
  const body = parseBody(LogPlannedMealBodySchema, await readJson(c.req.raw));
  const { plan, meal, created } = await logPlannedMeal(ctxOf(c), c.req.param("id"), body);
  const response: LogPlannedMealResponse = { plan, meal };
  return c.json(response, created ? 201 : 200);
});

mealPlanRoutes.post("/v1/meal-plan/:id/swap", requireAuth, async (c) => {
  const body = parseBody(SwapBodySchema, await readJson(c.req.raw));
  return c.json(await swapPlannedMeal(ctxOf(c), c.req.param("id"), body));
});

mealPlanRoutes.post("/v1/meal-plan/:id/rebalance", requireAuth, async (c) => {
  const body = parseBody(RebalanceBodySchema, await readJson(c.req.raw));
  const ctx = ctxOf(c);
  await requireAiAccess(ctx.db, ctx.userId, "meal_plan");
  const dayId = c.req.param("id");
  const stateToken = await mealDayStateToken(ctx.db, ctx.userId, { dayId });
  const dedupe = { userId: ctx.userId, feature: "meal_rebalance", idempotencyKey: c.req.header("Idempotency-Key"), body: { dayId, ...body }, stateToken };
  return c.json(await withAiDedupe(ctx.db, dedupe, () => rebalancePlan(ctx, dayId, body)));
});

// User-authored planned meals (no AI). `:itemId` is the planned meal id (`meals[].id`).
mealPlanRoutes.post("/v1/meal-plan/items", requireAuth, async (c) => {
  const body = parseBody(CreateMealPlanItemBodySchema, await c.req.json().catch(() => ({})));
  const { db, userId } = ctxOf(c);
  return c.json(await createPlannedItem(db, userId, body), 201);
});

mealPlanRoutes.patch("/v1/meal-plan/items/:itemId", requireAuth, async (c) => {
  const body = parseBody(PatchMealPlanItemBodySchema, await c.req.json().catch(() => ({})));
  const { db, userId } = ctxOf(c);
  return c.json(await updatePlannedItem(db, userId, c.req.param("itemId"), body));
});

mealPlanRoutes.delete("/v1/meal-plan/items/:itemId", requireAuth, async (c) => {
  const { db, userId } = ctxOf(c);
  const response: DeleteMealPlanItemResponse = {
    plan: await deletePlannedItem(db, userId, c.req.param("itemId")),
  };
  return c.json(response);
});
