/**
 * AMI-236 templates part 1 on LOCAL D1: CRUD + validation, limits + race, idempotency, version
 * conflict, ownership, rate limit. All as a FREE user (hand-made templates are free).
 *   npm run db:migrate:local -w @mirra/api   # once
 *   npm run test:templates -w @mirra/api
 */
import { addUser, body, check, cleanupUsers, failureCount, openHarness } from "./lib/templates-harness";

const tag = Date.now().toString(36);
const U = { free: `tp-free-${tag}`, other: `tp-other-${tag}`, cap: `tp-cap-${tag}`, rl: `tp-rl-${tag}` };
const ex = (exerciseId: string, extra: Record<string, unknown> = {}) => ({ exerciseId, sets: 3, repsMin: 8, repsMax: 12, restSec: 90, ...extra });

const run = async () => {
  const h = await openHarness();
  const { call, json, d1 } = h;
  try {
    for (const u of Object.values(U)) await addUser(h, u);

    // --- 1. CRUD + validation ---------------------------------------------------------------
    const empty = await json(await call(U.free, "GET", "/v1/templates"));
    check(Array.isArray(empty.items) && empty.items.length === 0 && empty.limits?.maxTemplates === 50 && empty.limits?.maxExercises === 20, "no templates → items [], limits 50 / 20");

    const created = await call(U.free, "POST", "/v1/templates", { ...body("Push A"), exercises: [ex("bench_press", { note: "  pause at chest  " }), ex("overhead_press"), ex("plank", { repsMin: 30, repsMax: 45 })] });
    const t = await json(created);
    const rows = t.exercises as { id: string; name: string; missing: boolean; scoring: string; primaryMuscle: string; note: string | null }[];
    check(created.status === 201 && t.source === "manual" && t.version === 1 && t.exerciseCount === 3, "free user create → 201 manual v1", `${created.status} ${JSON.stringify(t).slice(0, 160)}`);
    check(rows.every((r) => r.id.startsWith("tx_")) && rows[0]?.name === "Barbell Bench Press" && rows[0]?.primaryMuscle === "chest" && rows[0]?.note === "pause at chest", "rows: tx_ ids, catalog name, primaryMuscle, trimmed note");
    check(rows[2]?.scoring === "time" && rows.every((r) => r.missing === false) && typeof t.estimatedMin === "number" && t.estimatedMin >= 5, "plank scoring time (seconds), missing false, estimatedMin");
    const got = await call(U.free, "GET", `/v1/templates/${t.id}`);
    check(got.status === 200 && (await json(got)).id === t.id, "GET :id → 200");

    const twenty = await call(U.free, "POST", "/v1/templates", { name: "Twenty", exercises: Array.from({ length: 20 }, () => ex("push_up")) });
    const tw = await json(twenty);
    check(twenty.status === 201 && new Set((tw.exercises as { id: string }[]).map((r) => r.id)).size === 20, "20 exercises (same lift 20x) → 201 with 20 distinct row ids");
    const bad: [string, unknown][] = [
      ["21 exercises", { name: "x", exercises: Array.from({ length: 21 }, () => ex("push_up")) }],
      ["0 exercises", { name: "x", exercises: [] }],
      ["reps 0", { name: "x", exercises: [ex("push_up", { repsMin: 0 })] }],
      ["repsMin > repsMax", { name: "x", exercises: [ex("push_up", { repsMin: 12, repsMax: 8 })] }],
      ["rest 601", { name: "x", exercises: [ex("push_up", { restSec: 601 })] }],
      ["sets 11", { name: "x", exercises: [ex("push_up", { sets: 11 })] }],
      ["name 61", { name: "n".repeat(61), exercises: [ex("push_up")] }],
      ["name control char", { name: "Push\u0007day", exercises: [ex("push_up")] }],
      ["empty name", { name: "   ", exercises: [ex("push_up")] }],
      ["reps 51 on a rep lift", { name: "x", exercises: [ex("push_up", { repsMin: 40, repsMax: 51 })] }],
      ["plank 2-3 s", { name: "x", exercises: [ex("plank", { repsMin: 2, repsMax: 3 })] }],
      ["note 201", { name: "x", exercises: [ex("push_up", { note: "n".repeat(201) })] }],
      ["17 KB body", { ...body("x"), pad: "x".repeat(17 * 1024) }],
      ["not JSON", "{oops"],
    ];
    for (const [label, b] of bad) {
      const r = await call(U.free, "POST", "/v1/templates", b);
      check(r.status === 400, `${label} → 400`, String(r.status));
    }
    const unknown = await call(U.free, "POST", "/v1/templates", body("x", ["bench_press", "moon_press"]));
    const ub = await json(unknown);
    check(unknown.status === 400 && JSON.stringify(ub.error?.unknownExerciseIds) === '["moon_press"]', "unknown exerciseId → 400 { unknownExerciseIds }", JSON.stringify(ub));

    // PUT: reorder + edit keeps row ids, version + 1
    const put = await call(U.free, "PUT", `/v1/templates/${t.id}`, {
      name: "Push A v2",
      version: 1,
      exercises: [{ ...ex("overhead_press"), id: rows[1]!.id }, { ...ex("bench_press", { sets: 5 }), id: rows[0]!.id }, ex("dumbbell_bench_press")],
    });
    const p = await json(put);
    const pr = p.exercises as { id: string; exerciseId: string }[];
    check(put.status === 200 && p.version === 2 && p.name === "Push A v2" && pr[0]?.id === rows[1]!.id && pr[1]?.id === rows[0]!.id && pr[2]!.id.startsWith("tx_") && ![rows[0]!.id, rows[1]!.id].includes(pr[2]!.id), "PUT reorder keeps row ids, new row gets a new id, version 2", JSON.stringify(p).slice(0, 200));
    // --- 4. version conflict
    const stale = await call(U.free, "PUT", `/v1/templates/${t.id}`, { ...body("Old device"), version: 1 });
    check(stale.status === 409 && (await json(stale)).error?.code === "conflict", "stale version → 409 conflict");

    const dup = await call(U.free, "POST", `/v1/templates/${t.id}/duplicate`, {});
    const d = await json(dup);
    check(dup.status === 201 && d.name === "Push A v2 (copy)" && d.source === "manual" && d.id !== t.id && d.exerciseCount === 3, "duplicate → 201 '<name> (copy)'");
    const longDup = await json(await call(U.free, "POST", `/v1/templates/${(await json(await call(U.free, "POST", "/v1/templates", body("L".repeat(60))))).id}/duplicate`, {}));
    check(typeof longDup.name === "string" && longDup.name.length <= 60 && longDup.name.endsWith(" (copy)"), "duplicate of a 60-char name stays ≤ 60");

    const del = await call(U.free, "DELETE", `/v1/templates/${d.id}`);
    const del2 = await call(U.free, "DELETE", `/v1/templates/${d.id}`);
    check(del.status === 200 && del2.status === 404, "delete → 200, again → 404");
    const list = await json(await call(U.free, "GET", "/v1/templates"));
    check(list.items.length === 4 && list.items[0].updatedAt >= list.items[1].updatedAt, "list sorted by updatedAt desc", String(list.items.length));

    // --- 5. ownership: another user's id → 404, never 403
    for (const [m, path, b] of [
      ["GET", `/v1/templates/${t.id}`, undefined],
      ["PUT", `/v1/templates/${t.id}`, { ...body("hijack"), version: 2 }],
      ["DELETE", `/v1/templates/${t.id}`, undefined],
      ["POST", `/v1/templates/${t.id}/duplicate`, {}],
      ["POST", "/v1/workouts/sessions", { templateId: t.id }],
    ] as [string, string, unknown][]) {
      const r = await call(U.other, m, path, b);
      check(r.status === 404, `other user ${m} ${path.replace(t.id, ":id")} → 404`, String(r.status));
    }
    check((await json(await call(U.free, "GET", `/v1/templates/${t.id}`))).name === "Push A v2", "owner's template untouched");

    // --- 3. idempotency
    const k = { "Idempotency-Key": `create-${tag}` };
    const i1 = await call(U.free, "POST", "/v1/templates", body("Idem"), k);
    const i2 = await call(U.free, "POST", "/v1/templates", body("Idem"), k);
    const [b1, b2] = [await json(i1), await json(i2)];
    const idemRows = await d1.prepare("SELECT count(*) n FROM workout_templates WHERE user_id = ?1 AND name = 'Idem'").bind(U.free).first<{ n: number }>();
    check(i1.status === 201 && i2.status === 200 && b1.id === b2.id && idemRows?.n === 1, "same Idempotency-Key → 201 then 200, one row");
    const dk = { "Idempotency-Key": `dup-${tag}` };
    const dd1 = await json(await call(U.free, "POST", `/v1/templates/${t.id}/duplicate`, {}, dk));
    const dd2 = await call(U.free, "POST", `/v1/templates/${t.id}/duplicate`, {}, dk);
    check(dd2.status === 200 && (await json(dd2)).id === dd1.id, "duplicate replay → same template (200)");

    // --- 2. limits + race: 49 rows, two parallel creates → exactly one wins
    const ins = d1.prepare("INSERT INTO workout_templates (id, user_id, name, exercises_json, exercise_count) VALUES (?1, ?2, 'seed', '[]', 0)");
    await d1.batch(Array.from({ length: 49 }, (_, i) => ins.bind(`seed-${tag}-${i}`, U.cap)));
    const [r1, r2] = await Promise.all([call(U.cap, "POST", "/v1/templates", body("Race 1")), call(U.cap, "POST", "/v1/templates", body("Race 2"))]);
    const statuses = [r1.status, r2.status].sort();
    const loser = await json(r1.status === 409 ? r1 : r2);
    const capCount = await d1.prepare("SELECT count(*) n FROM workout_templates WHERE user_id = ?1").bind(U.cap).first<{ n: number }>();
    check(statuses[0] === 201 && statuses[1] === 409 && capCount?.n === 50, "2 concurrent creates at 49 → one 201, one 409; 50 rows", `${statuses} n=${capCount?.n}`);
    check(loser.error?.code === "limit_reached" && loser.error?.limit === 50 && loser.error?.kind === "templates", "409 limit_reached { limit: 50, kind: templates }", JSON.stringify(loser));
    const capDup = await call(U.cap, "POST", `/v1/templates/seed-${tag}-0/duplicate`, {});
    check(capDup.status === 409 && (await json(capDup)).error?.code === "limit_reached", "at cap: duplicate → 409 limit_reached");
    h.env.TEMPLATES_MAX_PER_USER = "60";
    const lifted = await json(await call(U.cap, "GET", "/v1/templates"));
    const afterLift = await call(U.cap, "POST", "/v1/templates", body("Over env cap"));
    delete h.env.TEMPLATES_MAX_PER_USER;
    check(lifted.limits?.maxTemplates === 60 && afterLift.status === 201, "TEMPLATES_MAX_PER_USER=60 → limits 60, create allowed");

    // --- rate limit: 61st write in the hour → 429
    await d1.prepare("INSERT INTO rate_limits (key, count, window_start) VALUES (?1, 60, ?2)").bind(`tpl_write:${U.rl}`, Date.now()).run();
    const limited = await call(U.rl, "POST", "/v1/templates", body("Too many"));
    check(limited.status === 429 && (await json(limited)).error?.code === "rate_limited", "61st write in an hour → 429 rate_limited");
    const readOk = await call(U.rl, "GET", "/v1/templates");
    check(readOk.status === 200, "reads are not rate limited");
  } finally {
    await cleanupUsers(h, Object.values(U));
    await h.dispose();
  }
  const failures = failureCount();
  console.log(failures === 0 ? "\nassert-templates: ok" : `\nassert-templates: ${failures} failure(s)`);
  if (failures > 0) process.exit(1);
};

void run().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
