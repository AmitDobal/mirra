import {
  CoachAdviseBodySchema,
  CoachReviseBodySchema,
  ReviseApplyBodySchema,
  type CoachAdviseResponse,
} from "@mirra/contracts";
import { eq } from "drizzle-orm";
import { Hono } from "hono";

import { createDb } from "../db";
import { preferences } from "../db/schema";
import type { MirraEnv } from "../env";
import { getCoachAdvisor } from "../lib/coach-advisor";
import { parseBody } from "../lib/validate";
import type { AuthVars } from "../middleware/auth";
import { requireAuth } from "../middleware/auth";
import { withAiCredits } from "../services/credits-gate";
import { loadCycleAware } from "../services/coach-cycle";
import { buildGoalContextSafe } from "../services/goal-context";
import { resolveAiProvider } from "../lib/ai/resolve-provider";
import { applyDraft, revisePlans } from "../services/plan-revise";
import { requireAiAccess } from "../lib/entitlement";
import { withAiDedupe } from "../services/ai-dedupe";
import { mealDayStateToken, workoutPlanStateToken } from "../services/ai-state-token";
import { dateOrUserToday } from "../services/user-day";

export const coachRoutes = new Hono<{
  Bindings: MirraEnv;
  Variables: AuthVars;
}>();

const readinessToScore = (
  readiness: number | "push" | "rest" | undefined,
): number | undefined => {
  if (typeof readiness === "number") return readiness;
  if (readiness === "push") return 8;
  if (readiness === "rest") return 3;
  return undefined;
};

const statusFromBody = (
  status: string | undefined,
  readiness: number | "push" | "rest" | undefined,
): string => {
  if (status) return status;
  if (readiness === "rest") return "skipped";
  if (readiness === "push") return "partial";
  return "partial";
};

coachRoutes.post("/v1/coach/advise", requireAuth, async (c) => {
  const body = parseBody(CoachAdviseBodySchema, await c.req.json());
  const userId = c.get("userId");
  const db = createDb(c.env.DB);
  // AMI-224: AI coach is Pro-only, even in forced-heuristic mode.
  await requireAiAccess(db, userId, "coach");
  const forceHeuristic = c.req.header("x-mirra-ai-mode")?.toLowerCase() === "heuristic";
  const advisor = getCoachAdvisor(c.env, db, { forceHeuristic });
  const [prefs] = await db
    .select({ trainerPersona: preferences.trainerPersona })
    .from(preferences)
    .where(eq(preferences.userId, userId))
    .limit(1);
  const [goal, cycleAware] = await Promise.all([buildGoalContextSafe(db, userId), loadCycleAware(db, userId)]);
  const dedupe = { userId, feature: "coach", idempotencyKey: c.req.header("Idempotency-Key"), body };
  const result = await withAiDedupe(db, dedupe, () => withAiCredits(
    { env: c.env, db, userId },
    {
      feature: "coach",
      paid: !forceHeuristic && resolveAiProvider(c.env) === "openai",
      wasPaid: (r) => r.source === "openai",
    },
    () =>
      advisor.advise({
        userId,
        readiness: readinessToScore(body.readiness),
        status: statusFromBody(body.status, body.readiness),
        note: body.note,
        vectorId: body.vectorId,
        context: body.context ?? body.localDate,
        persona: prefs?.trainerPersona ?? undefined,
        goal,
        ...(cycleAware && { cycleAware }),
      }),
  ));
  const response: CoachAdviseResponse = {
    message: result.message,
    vectors: result.vectors,
    rebuildSuggested: result.rebuildSuggested,
    coachMessage: result.message,
  };
  return c.json(response);
});

/** Plan chat: revise the existing meal/workout plans from a chat message. */
coachRoutes.post("/v1/coach/revise", requireAuth, async (c) => {
  const body = parseBody(CoachReviseBodySchema, await c.req.json().catch(() => ({})));
  const db = createDb(c.env.DB);
  const userId = c.get("userId");
  await requireAiAccess(db, userId, "revise");
  const date = await dateOrUserToday(db, userId, body.date);
  const [planState, mealState] = await Promise.all([workoutPlanStateToken(db, userId), mealDayStateToken(db, userId, { date })]);
  const stateToken = `${planState}#${mealState}`;
  const dedupe = { userId, feature: "revise", idempotencyKey: c.req.header("Idempotency-Key"), body, stateToken };
  const response = await withAiDedupe(db, dedupe, () => revisePlans({ env: c.env, db, userId }, body));
  return c.json(response);
});

/** Plan chat v2: commit a previewed draft (no AI call). 410 applied/expired, 409 plan_changed. */
coachRoutes.post("/v1/coach/revise/apply", requireAuth, async (c) => {
  const body = parseBody(ReviseApplyBodySchema, await c.req.json().catch(() => ({})));
  const response = await applyDraft(
    { env: c.env, db: createDb(c.env.DB), userId: c.get("userId") },
    body.draftId,
  );
  return c.json(response);
});
