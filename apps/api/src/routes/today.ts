import type { TodayResponse } from "@mirra/contracts";
import { and, eq } from "drizzle-orm";
import { Hono } from "hono";

import { createDb } from "../db";
import { checkIns, meals } from "../db/schema";
import type { MirraEnv } from "../env";
import { clientDateOr, dayBoundsIn, localDateIn } from "../lib/dates";
import type { AuthVars } from "../middleware/auth";
import { requireAuth } from "../middleware/auth";
import { loadMissedYesterday } from "../services/missed-day";
import { defaultFuelTargets, loadCurrentPlan } from "../services/plan-loaders";
import { userTz } from "../services/user-day";

export const todayRoutes = new Hono<{
  Bindings: MirraEnv;
  Variables: AuthVars;
}>();

todayRoutes.get("/v1/today", requireAuth, async (c) => {
  const userId = c.get("userId");
  const db = createDb(c.env.DB);
  const tz = await userTz(db, userId);
  // AMI-231: the app sends its device date so `missedYesterday` matches the day the user sees.
  // Missing / bad format / not a real date → profile timezone (never a 400 on Today).
  const date = clientDateOr(c.req.query("date"), localDateIn(tz));
  const current = await loadCurrentPlan(db, userId);
  // Prefer exact date; else same weekday in the stored week (plan kept until rebuild).
  const utcDay = new Date(`${date}T12:00:00.000Z`).getUTCDay();
  const mondayIndex = utcDay === 0 ? 6 : utcDay - 1;
  const day =
    current.days.find((d) => d.date === date) ??
    current.days.find((d) => d.dayIndex === mondayIndex) ??
    null;
  const workout =
    day?.workoutId != null
      ? (current.workouts.find((w) => w.id === day.workoutId) ?? null)
      : null;

  const { start, end } = dayBoundsIn(tz, date);
  const mealRows = await db.select().from(meals).where(eq(meals.userId, userId));
  const todayMeals = mealRows.filter((m) => {
    const t = m.eatenAt instanceof Date ? m.eatenAt.getTime() : Number(m.eatenAt);
    return t >= start && t < end;
  });
  const kcalLogged = todayMeals.reduce((s, m) => s + m.kcal, 0);
  const proteinGLogged = todayMeals.reduce((s, m) => s + m.proteinG, 0);
  const targets = defaultFuelTargets(current.plan?.summary ?? null);

  const [checkIn] = await db
    .select()
    .from(checkIns)
    .where(and(eq(checkIns.userId, userId), eq(checkIns.localDate, date)))
    .limit(1);

  const body: TodayResponse = {
    date,
    workout,
    day: day ? { id: day.id, kind: day.kind, label: day.label } : null,
    fuel: {
      kcalTarget: targets.kcal,
      kcalLogged,
      kcalRemaining: Math.max(0, targets.kcal - kcalLogged),
      proteinGTarget: targets.proteinG,
      proteinGLogged,
    },
    weekStrip: current.days.map((d) => ({
      date: d.date,
      dayIndex: d.dayIndex,
      kind: d.kind,
      label: d.label,
      isToday: d.date === date,
    })),
    checkInDue: !checkIn,
    missedYesterday: await loadMissedYesterday(db, userId, date, current.days),
    summary: current.plan?.summary ?? null,
  };
  return c.json(body);
});
