/**
 * AMI-231: r5 code-review fixes on the AI paywall, offline (in-memory D1, no network).
 *   npm run test:ai-review -w @mirra/api
 * Covers: dedupe compare-and-delete on a stale pending claim (no double run), dedupe state token.
 */
import assert from "node:assert/strict";

import { createDb } from "../src/db";
import { dedupeKeyOf, withAiDedupe } from "../src/services/ai-dedupe";
import { mealDayStateToken, workoutPlanStateToken } from "../src/services/ai-state-token";
import { createMemoryD1 } from "./lib/memory-d1";

type Stmt = { bind: (...a: unknown[]) => Stmt; run: () => Promise<unknown> } & Record<string, unknown>;

/** D1 whose next stale-claim DELETE first awaits `hook` (forces the race interleave). */
const hookedD1 = () => {
  const { d1, sqlite } = createMemoryD1();
  let hook: (() => Promise<void>) | null = null;
  const wrap = (s: Stmt, sql: string): Stmt => ({
    ...s,
    bind: (...a: unknown[]) => wrap(s.bind(...a), sql),
    run: async () => {
      if (hook && /^DELETE FROM ai_request_dedupe WHERE user_id = \?1 AND dedupe_key = \?2/.test(sql)) {
        const h = hook;
        hook = null;
        await h();
      }
      return s.run();
    },
  });
  const proxy = { ...d1, prepare: (sql: string) => wrap((d1 as unknown as { prepare: (q: string) => Stmt }).prepare(sql), sql) };
  return { db: createDb(proxy as unknown as D1Database), sqlite, setHook: (h: () => Promise<void>) => (hook = h) };
};

const run = async () => {
  // ── #4 stale pending race: the slower request must not delete the faster one's fresh claim ──
  {
    const { db, sqlite, setHook } = hookedD1();
    const now = Date.now();
    const input = { userId: "u-race", feature: "coach", body: { q: 1 } };
    // A dead claim (worker killed mid-call) for the same key, older than the stale horizon.
    sqlite.prepare("INSERT INTO users (id) VALUES (?)").run("u-race");
    const k = await dedupeKeyOf("coach", null, input.body);
    sqlite
      .prepare("INSERT INTO ai_request_dedupe (user_id, dedupe_key, feature, status, created_at) VALUES (?, ?, 'coach', 'pending', ?)")
      .run("u-race", k, now - 200_000);

    let runs = 0;
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    let fastRunning!: () => void;
    const fastStarted = new Promise<void>((r) => (fastRunning = r));
    let fast: Promise<unknown> | null = null;
    // Slow request A reads the stale row; before its DELETE runs, fast request B sweeps + claims.
    setHook(async () => {
      fast = withAiDedupe(db, { ...input, nowMs: now + 1 }, async () => {
        runs += 1;
        fastRunning();
        await gate;
        return { by: "fast" };
      });
      await fastStarted;
    });
    const slow = await withAiDedupe(db, { ...input, nowMs: now }, async () => {
      runs += 1;
      return { by: "slow" };
    }).catch((e: { status?: number }) => e);
    release();
    await fast;
    assert.equal(runs, 1, "only one of the two racing requests runs");
    assert.equal((slow as { status?: number }).status, 409, "the slower request gets 409");
    console.log("ok  #4 stale pending race: compare-and-delete keeps the fresh claim (1 run, 409)");
  }

  // ── #5 state token: same body, changed plan → runs again; same plan → replay ──
  {
    const { d1, sqlite } = createMemoryD1();
    sqlite.prepare("INSERT INTO users (id) VALUES (?)").run("u-state");
    const db = createDb(d1);
    let runs = 0;
    const call = (stateToken: string) =>
      withAiDedupe(db, { userId: "u-state", feature: "meal_rebalance", body: { dayId: "d1" }, stateToken }, async () => {
        runs += 1;
        return { n: runs };
      });
    const a = await call("v1");
    const b = await call("v1");
    assert.deepEqual(a, b, "same body + same state → replay");
    assert.equal(runs, 1);
    const c = await call("v2");
    assert.equal(runs, 2, "plan changed (new state token) → runs again");
    assert.deepEqual(c, { n: 2 });
    let idemRuns = 0;
    const idem = (stateToken: string) =>
      withAiDedupe(db, { userId: "u-state", feature: "meal_rebalance", idempotencyKey: "tap-1", body: {}, stateToken }, async () => ({ n: ++idemRuns }));
    await idem("v1");
    await idem("v2");
    assert.equal(idemRuns, 1, "explicit Idempotency-Key replays even after the plan changed (retry of the same tap)");
    // Tokens move when the meal day / workout plan changes.
    sqlite.exec(`INSERT INTO meal_plan_days (id, user_id, local_date, source, targets_json) VALUES ('d1', 'u-state', '2026-12-03', 'heuristic', '{}');
      INSERT INTO meal_plan_items (id, day_id, slot, position, title, items_json, kcal, updated_at) VALUES ('i1', 'd1', 'lunch', 0, 'Bowl', '[]', 600, 1);`);
    const t1 = await mealDayStateToken(db, "u-state", { dayId: "d1" });
    assert.equal(t1, await mealDayStateToken(db, "u-state", { date: "2026-12-03" }), "by id and by date agree");
    sqlite.exec("UPDATE meal_plan_items SET title = 'Wrap', updated_at = 2 WHERE id = 'i1'");
    assert.notEqual(await mealDayStateToken(db, "u-state", { dayId: "d1" }), t1, "meal token changes after a swap");
    assert.equal(await mealDayStateToken(db, "u-state", { date: "2026-12-04" }), "meal:none");
    const p0 = await workoutPlanStateToken(db, "u-state");
    sqlite.exec(`INSERT INTO plans (id, user_id, version, status, week_start, source) VALUES ('p1', 'u-state', 1, 'ready', '2026-11-30', 'onboarding');
      INSERT INTO workouts (id, plan_id, title, duration_min) VALUES ('w1', 'p1', 'A', 45);
      INSERT INTO workout_exercises (id, workout_id, name, target_sets, target_reps) VALUES ('e1', 'w1', 'Squat', 3, '8');`);
    const p1 = await workoutPlanStateToken(db, "u-state");
    assert.notEqual(p1, p0);
    sqlite.exec("UPDATE workout_exercises SET target_sets = 4 WHERE id = 'e1'");
    assert.notEqual(await workoutPlanStateToken(db, "u-state"), p1, "plan token changes after an in-place exercise edit");
    console.log("ok  #5 dedupe state token: stale body-hash replay avoided; header key still idempotent");
  }

  console.log("\nassert-ai-review-fixes: ok");
};

void run().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
