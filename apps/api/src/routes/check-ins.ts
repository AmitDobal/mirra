import {
  CheckInBodySchema,
  CheckInListQuerySchema,
  type CheckInListResponse,
  type CheckInResponse,
  type CheckInStatus,
} from "@mirra/contracts";
import { and, desc, eq, gte, lte } from "drizzle-orm";
import { Hono } from "hono";

import { createDb } from "../db";
import { checkIns } from "../db/schema";
import type { MirraEnv } from "../env";
import { getCoachAdvisor, hasOpenAi } from "../lib/coach-advisor";
import { getEntitlementTier } from "../services/ai-budget";
import { msToUnix } from "../lib/dates";
import { newId } from "../lib/id";
import { decodeCursor, olderThan, toPage } from "../lib/pagination";
import { parseBody } from "../lib/validate";
import type { AuthVars } from "../middleware/auth";
import { requireAuth } from "../middleware/auth";
import { recordAttendanceSafe } from "../services/attendance";
import { loadCycleAware } from "../services/coach-cycle";
import { buildGoalContextSafe } from "../services/goal-context";
import { refreshGoalSafe } from "../services/goal-refresh";
import { recomputeCheckInStreakSafe } from "../services/streaks";
import { loadTrainerPersona } from "../services/trainer-persona";

export const checkInRoutes = new Hono<{
  Bindings: MirraEnv;
  Variables: AuthVars;
}>();

/** History list (r6 §6.3): newest first, `from` / `to` inclusive local dates, cursor paging. Free + Pro. */
checkInRoutes.get("/v1/check-ins", requireAuth, async (c) => {
  const q = parseBody(CheckInListQuerySchema, c.req.query());
  const db = createDb(c.env.DB);
  const cursor = q.cursor ? decodeCursor(q.cursor) : null;
  const rows = await db
    .select()
    .from(checkIns)
    .where(
      and(
        eq(checkIns.userId, c.get("userId")),
        q.from ? gte(checkIns.localDate, q.from) : undefined,
        q.to ? lte(checkIns.localDate, q.to) : undefined,
        cursor ? olderThan(checkIns.createdAt, checkIns.id, cursor) : undefined,
      ),
    )
    .orderBy(desc(checkIns.createdAt), desc(checkIns.id))
    .limit(q.limit + 1);
  const page = toPage(rows, q.limit, (r) => r.createdAt.getTime());
  const body: CheckInListResponse = {
    items: page.items.map((r) => ({
      id: r.id,
      localDate: r.localDate,
      status: r.status as CheckInStatus,
      note: r.note,
      triggeredRebuild: r.triggeredRebuild,
      createdAt: r.createdAt.getTime(),
    })),
    nextCursor: page.nextCursor,
  };
  return c.json(body);
});

checkInRoutes.post("/v1/check-ins", requireAuth, async (c) => {
  const body = parseBody(CheckInBodySchema, await c.req.json());
  const userId = c.get("userId");
  const db = createDb(c.env.DB);
  const now = new Date();
  const id = newId();
  const triggeredRebuild = body.status === "skipped";

  await db
    .insert(checkIns)
    .values({
      id,
      userId,
      localDate: body.localDate,
      status: body.status,
      note: body.note ?? null,
      triggeredRebuild,
      createdAt: now,
    })
    .onConflictDoUpdate({
      target: [checkIns.userId, checkIns.localDate],
      set: {
        status: body.status,
        note: body.note ?? null,
        triggeredRebuild,
      },
    });

  await recordAttendanceSafe(db, userId, "checkedIn");
  await recomputeCheckInStreakSafe(db, userId);
  await refreshGoalSafe(db, userId, "check_in");

  let coachMessage: string | undefined;
  // AMI-224: the AI coach line is Pro-only; free check-ins save without it.
  if (hasOpenAi(c.env) && (await getEntitlementTier(db, userId)) === "pro") {
    try {
      // AMI-184: same persona + GoalContext as POST /v1/coach/advise (after the goal refresh).
      // AMI-188: plus the cycle flag (ask how she feels; never track or infer).
      const [persona, goal, cycleAware] = await Promise.all([
        loadTrainerPersona(db, userId),
        buildGoalContextSafe(db, userId),
        loadCycleAware(db, userId),
      ]);
      const advise = await getCoachAdvisor(c.env, db).advise({
        userId,
        status: body.status,
        note: body.note ?? undefined,
        context: body.localDate,
        persona,
        goal,
        ...(cycleAware && { cycleAware }),
      });
      coachMessage = advise.message;
    } catch {
      // Non-fatal — check-in already persisted.
    }
  }

  const response: CheckInResponse = {
    id,
    localDate: body.localDate,
    status: body.status as CheckInStatus,
    note: body.note ?? null,
    triggeredRebuild,
    createdAt: msToUnix(now) ?? Date.now(),
    ...(coachMessage ? { coachMessage } : {}),
  };
  return c.json(response, 201);
});
