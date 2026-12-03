/**
 * r6 owner decision "free users in app": every non-AI endpoint works for a FREE user (plan
 * preview read, live workout logging, manual meals, water / weight, history, check-ins list,
 * hand-made templates + start), with zero OpenAI calls. The AI side (every AI endpoint → 403
 * `pro_required`) is the matrix in assert-ai-paywall.ts, which includes `/v1/templates/ai`.
 *   npm run test:ai-paywall -w @mirra/api
 */
import { addUser, check, cleanupUsers, failureCount, installOpenAiStub, onboard, openHarness, restoreFetch, stub } from "./lib/templates-harness";

const tag = Date.now().toString(36);
const U = { free: `fia-free-${tag}` };
const today = new Date().toISOString().slice(0, 10);

const run = async () => {
  installOpenAiStub();
  const h = await openHarness();
  const { call, json } = h;
  const ok = async (label: string, method: string, path: string, body?: unknown, want = [200, 201]) => {
    const r = await call(U.free, method, path, body);
    const b = await json(r);
    check(want.includes(r.status), `free: ${label} → ${r.status}`, JSON.stringify(b).slice(0, 160));
    return b;
  };
  try {
    await addUser(h, U.free);
    await onboard(h, U.free);
    const c0 = stub.calls;

    const gen = await ok("plan preview generate", "POST", "/v1/plans/generate", {});
    await ok("plan job", "GET", `/v1/plans/jobs/${gen.jobId}`);
    const plan = await ok("plan read", "GET", "/v1/plans/current");
    await ok("today", "GET", "/v1/today");
    await ok("exercise catalog", "GET", "/v1/exercises?limit=5");

    // live workout from the plan
    const s = await ok("start plan session", "POST", "/v1/workouts/sessions", { workoutId: plan.workouts[0].id });
    await ok("log set", "POST", `/v1/workouts/sessions/${s.id}/sets`, { exerciseName: "Barbell Bench Press", setIndex: 1, reps: 8, weightKg: 50 });
    await ok("complete session", "POST", `/v1/workouts/sessions/${s.id}/complete`, { rpe: 7 });

    // manual logging
    await ok("manual meal log", "POST", "/v1/meals", { name: "Oats and berries", mealSlot: "breakfast", kcal: 420, proteinG: 18 });
    await ok("meals list", "GET", "/v1/meals");
    await ok("water log", "POST", "/v1/water", { ml: 500 });
    await ok("weight log", "POST", "/v1/weight", { kg: 75.5 });
    await ok("check-in", "POST", "/v1/check-ins", { localDate: today, status: "done" });

    // history
    const hist = await ok("sessions list (date range)", "GET", `/v1/workouts/sessions?from=${today}&to=${today}`);
    check(Array.isArray(hist.items) && hist.items.length === 1 && hist.from === today, "date-range filter returns today's session", JSON.stringify(hist).slice(0, 160));
    const outside = await ok("sessions list (old range)", "GET", "/v1/workouts/sessions?from=2020-01-01&to=2020-01-31");
    check(outside.items?.length === 0, "a range with no sessions → empty list");
    await ok("workout summary", "GET", "/v1/workouts/summary?range=week");
    await ok("day history", "GET", `/v1/history/day?date=${today}`);
    const cis = await ok("check-ins list", "GET", `/v1/check-ins?from=${today}&to=${today}&limit=5`);
    check(cis.items?.length === 1 && cis.items[0].localDate === today && cis.nextCursor === null, "check-ins list: today's check-in, no next page");
    const badRange = await call(U.free, "GET", "/v1/check-ins?from=2026-12-05&to=2026-12-01");
    check(badRange.status === 400, "check-ins list: from after to → 400");

    // hand-made templates + start
    const t = await ok("template create", "POST", "/v1/templates", { name: "Free push", exercises: [{ exerciseId: "push_up", sets: 3, repsMin: 8, repsMax: 15, restSec: 60 }] });
    await ok("templates list", "GET", "/v1/templates");
    await ok("template update", "PUT", `/v1/templates/${t.id}`, { name: "Free push 2", version: 1, exercises: [{ exerciseId: "push_up", sets: 4, repsMin: 8, repsMax: 15, restSec: 60 }] });
    await ok("template duplicate", "POST", `/v1/templates/${t.id}/duplicate`, {});
    const ts = await ok("template start", "POST", "/v1/workouts/sessions", { templateId: t.id });
    await ok("template session complete", "POST", `/v1/workouts/sessions/${ts.id}/complete`, {});
    await ok("save session as template", "POST", "/v1/templates/from-session", { sessionId: s.id });

    // credits: free shows 0 credits but the per-feature costs (incl. template_gen) for the sheet
    const credits = await ok("credits", "GET", "/v1/credits");
    check(credits.tier === "free" && credits.remaining === 0 && credits.costs?.template_gen === 2, "credits: free 0 left, costs.template_gen = 2", JSON.stringify(credits.costs));

    check(stub.calls === c0, "free non-AI flows: 0 OpenAI calls", String(stub.calls - c0));
  } finally {
    restoreFetch();
    for (const sql of ["DELETE FROM water_logs WHERE user_id = ?1", "DELETE FROM weight_logs WHERE user_id = ?1"]) {
      await h.d1.prepare(sql).bind(U.free).run().catch(() => undefined);
    }
    await cleanupUsers(h, Object.values(U));
    await h.dispose();
  }
  const failures = failureCount();
  console.log(failures === 0 ? "\nassert-free-in-app: ok" : `\nassert-free-in-app: ${failures} failure(s)`);
  if (failures > 0) process.exit(1);
};

void run().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
