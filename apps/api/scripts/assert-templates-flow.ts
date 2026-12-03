/**
 * AMI-236 templates part 2 on LOCAL D1: start from a template vs the weekly plan, history titles,
 * edit / delete mid-session, save a finished workout as a template, catalog-missing lifts, Pro
 * lapse. Free user throughout (except the lapse case).
 *   npm run test:templates -w @mirra/api
 */
import { addUser, check, cleanupUsers, failureCount, onboard, openHarness } from "./lib/templates-harness";

const tag = Date.now().toString(36);
const U = { flow: `tf-free-${tag}`, other: `tf-other-${tag}`, pro: `tf-pro-${tag}` };
const ex = (exerciseId: string, extra: Record<string, unknown> = {}) => ({ exerciseId, sets: 3, repsMin: 8, repsMax: 12, restSec: 90, ...extra });
const today = new Date().toISOString().slice(0, 10);

const run = async () => {
  const h = await openHarness();
  const { call, json, d1 } = h;
  const sql = (q: string, ...args: unknown[]) => d1.prepare(q).bind(...args);
  const planSnapshot = async () =>
    JSON.stringify(
      (
        await sql(
          `SELECT w.id, w.title, e.name, e.target_sets, e.target_reps, d.date, d.kind FROM plans p
           JOIN workouts w ON w.plan_id = p.id LEFT JOIN workout_exercises e ON e.workout_id = w.id
           LEFT JOIN plan_days d ON d.workout_id = w.id WHERE p.user_id = ?1 ORDER BY w.id, e.sort_order, e.id, d.date`,
          U.flow,
        ).all()
      ).results,
    );
  try {
    await addUser(h, U.flow);
    await addUser(h, U.other);
    await addUser(h, U.pro, { status: "active", expiresAt: Date.now() + 30 * 86_400_000 });
    await onboard(h, U.flow);
    const gen = await json(await call(U.flow, "POST", "/v1/plans/generate", {}));
    const job = await json(await call(U.flow, "GET", `/v1/plans/jobs/${gen.jobId}`));
    const plan = await json(await call(U.flow, "GET", "/v1/plans/current"));
    const planWorkoutId = (plan.workouts as { id: string }[] | undefined)?.[0]?.id;
    check(job.status === "done" && !!planWorkoutId, "free user has a preview plan", `${job.status} ${planWorkoutId}`);
    const before = await planSnapshot();

    const tpl = await json(await call(U.flow, "POST", "/v1/templates", { name: "Push A", exercises: [ex("bench_press"), ex("plank", { repsMin: 30, repsMax: 45, restSec: 60 })] }));
    const rows = tpl.exercises as { id: string; name: string }[];

    // --- 6. start + plan interplay -----------------------------------------------------------
    const both = await call(U.flow, "POST", "/v1/workouts/sessions", { workoutId: planWorkoutId, templateId: tpl.id });
    const neither = await call(U.flow, "POST", "/v1/workouts/sessions", {});
    check(both.status === 400 && neither.status === 400, "start with both / neither → 400", `${both.status}/${neither.status}`);
    const old = await call(U.flow, "POST", "/v1/workouts/sessions", { workoutId: planWorkoutId });
    const oldBody = await json(old);
    check(old.status === 201 && oldBody.workoutId === planWorkoutId && oldBody.templateId === null && oldBody.title === null, "old { workoutId } body unchanged → 201");
    const start = await call(U.flow, "POST", "/v1/workouts/sessions", { templateId: tpl.id });
    const s = await json(start);
    check(start.status === 201 && s.workoutId === null && s.templateId === tpl.id && s.title === "Push A", "start { templateId } → 201 with templateId + title", JSON.stringify(s));
    const used = await json(await call(U.flow, "GET", `/v1/templates/${tpl.id}`));
    check(used.timesUsed === 1 && typeof used.lastUsedAt === "number", "start bumps timesUsed + lastUsedAt");

    for (const [row, reps, kg] of [[rows[0]!, 10, 60], [rows[0]!, 9, 60], [rows[1]!, 40, null]] as const) {
      const r = await call(U.flow, "POST", `/v1/workouts/sessions/${s.id}/sets`, { exerciseId: row.id, exerciseName: row.name, setIndex: 1, reps, weightKg: kg });
      if (r.status !== 201) check(false, "log set on a template session", String(r.status));
    }
    await call(U.flow, "PUT", `/v1/templates/${tpl.id}`, { name: "Push B", version: 1, exercises: [{ ...ex("bench_press"), id: rows[0]!.id }, { ...ex("plank", { repsMin: 30, repsMax: 45, restSec: 60 }), id: rows[1]!.id }] });
    const done = await call(U.flow, "POST", `/v1/workouts/sessions/${s.id}/complete`, { rpe: 7 });
    const titleRow = await sql("SELECT title FROM workout_sessions WHERE id = ?1", s.id).first<{ title: string }>();
    check(done.status === 200 && titleRow?.title === "Push A", "edit mid-session keeps the session title; complete → 200");
    const att = await sql("SELECT workout_done FROM attendance_day WHERE user_id = ?1 AND local_date = ?2", U.flow, today).first<{ workout_done: number }>();
    check(att?.workout_done === 1, "template session marks the day done (attendance workoutDone)", JSON.stringify(att));
    check((await planSnapshot()) === before, "weekly plan rows unchanged by a template session");
    const hist = await json(await call(U.flow, "GET", "/v1/workouts/sessions"));
    const item = (hist.items as { id: string; title: string | null; templateId?: string | null }[]).find((i) => i.id === s.id);
    check(item?.title === "Push A" && item?.templateId === tpl.id, "history list: title fallback + templateId", JSON.stringify(item));
    const day = await json(await call(U.flow, "GET", `/v1/history/day?date=${today}`));
    check(day.workout?.title === "Push A" && day.workout?.sessions === 1, "day history: template session title", JSON.stringify(day.workout));

    // delete the template mid-session: template_id → NULL, title kept, complete still works
    const t2 = await json(await call(U.flow, "POST", "/v1/templates", { name: "Legs X", exercises: [ex("back_squat")] }));
    const s2 = await json(await call(U.flow, "POST", "/v1/workouts/sessions", { templateId: t2.id }));
    await call(U.flow, "DELETE", `/v1/templates/${t2.id}`);
    const orphan = await sql("SELECT template_id, title FROM workout_sessions WHERE id = ?1", s2.id).first<{ template_id: string | null; title: string }>();
    const done2 = await call(U.flow, "POST", `/v1/workouts/sessions/${s2.id}/complete`, {});
    check(orphan?.template_id === null && orphan?.title === "Legs X" && done2.status === 200, "delete mid-session → template_id NULL, title kept, complete 200", JSON.stringify(orphan));

    // --- 7. from-session --------------------------------------------------------------------
    const open = await call(U.flow, "POST", "/v1/templates/from-session", { sessionId: oldBody.id });
    check(open.status === 400, "from-session on an open session → 400 (finish first)", String(open.status));
    const notMine = await call(U.other, "POST", "/v1/templates/from-session", { sessionId: s.id });
    check(notMine.status === 404, "from-session on another user's session → 404");
    const key = { "Idempotency-Key": `fs-${tag}` };
    const fs = await call(U.flow, "POST", "/v1/templates/from-session", { sessionId: s.id }, key);
    const fsb = await json(fs);
    const fsRows = fsb.template?.exercises as { exerciseId: string; sets: number; repsMin: number; repsMax: number; restSec: number }[];
    check(fs.status === 201 && fsb.template.source === "session" && fsb.template.name === "Push A" && fsb.skipped.length === 0, "from-session → 201, source session, name = session title", JSON.stringify(fsb).slice(0, 200));
    check(fsRows?.[0]?.exerciseId === "bench_press" && fsRows[0].sets === 2 && fsRows[0].repsMin === 8 && fsRows[0].repsMax === 12, "sets = completed sets; reps from the template prescription", JSON.stringify(fsRows?.[0]));
    check(fsRows?.[1]?.exerciseId === "plank" && fsRows[1].repsMin === 30 && fsRows[1].restSec === 60, "time lift keeps seconds");
    const fs2 = await call(U.flow, "POST", "/v1/templates/from-session", { sessionId: s.id }, key);
    check(fs2.status === 200 && (await json(fs2)).template?.id === fsb.template.id, "from-session replay (same key) → 200, same template");

    const endedAt = Date.now();
    const mkSession = async (id: string, sets: [string, string | null, number][]) => {
      await sql("INSERT INTO workout_sessions (id, user_id, started_at, ended_at) VALUES (?1, ?2, ?3, ?4)", id, U.flow, endedAt - 3_600_000, endedAt).run();
      for (const [i, [name, canonical, reps]] of sets.entries()) {
        await sql("INSERT INTO set_logs (id, session_id, exercise_name, set_index, reps, completed, logged_at, canonical_id) VALUES (?1, ?2, ?3, ?4, ?5, 1, ?6, ?7)", `${id}-${i}`, id, name, i + 1, reps, endedAt - 3_000_000 + i * 1000, canonical).run();
      }
    };
    await mkSession(`tagonly-${tag}`, [["Grandma Swing", "tag:grandma_swing", 10], ["Grandma Swing", "tag:grandma_swing", 12]]);
    const tagOnly = await call(U.flow, "POST", "/v1/templates/from-session", { sessionId: `tagonly-${tag}` });
    check(tagOnly.status === 400, "from-session with only custom tag:* lifts → 400", String(tagOnly.status));
    await mkSession(`mixed-${tag}`, [["Back Squat", null, 5], ["Mystery Machine Thing", null, 10], ["Back Squat", null, 6], ["Back Squat", null, 5]]);
    const mixed = await json(await call(U.flow, "POST", "/v1/templates/from-session", { sessionId: `mixed-${tag}` }));
    const mr = mixed.template?.exercises?.[0];
    check(mixed.template?.exerciseCount === 1 && mr?.exerciseId === "back_squat" && mr.sets === 3 && mr.repsMin === 5 && mr.repsMax === 6 && mr.restSec === 90, "mixed: catalog lift saved (3 sets, reps 5-6, rest 90)", JSON.stringify(mixed).slice(0, 220));
    check(JSON.stringify(mixed.skipped) === '["Mystery Machine Thing"]' && /^Workout /.test(mixed.template?.name ?? ""), "mixed: unknown lift in skipped; name falls back to 'Workout <date>'", `${JSON.stringify(mixed.skipped)} ${mixed.template?.name}`);

    // --- 10. catalog-missing ----------------------------------------------------------------
    const goneRows = [
      { id: "tx_gone0000000", exerciseId: "retired_lift", name: "Retired Lift", sets: 3, repsMin: 8, repsMax: 10, restSec: 90, note: null },
      { id: "tx_live0000000", exerciseId: "bench_press", name: "Old Bench Name", sets: 3, repsMin: 8, repsMax: 10, restSec: 90, note: null },
    ];
    await sql("INSERT INTO workout_templates (id, user_id, name, exercises_json, exercise_count) VALUES (?1, ?2, 'Legacy', ?3, 2)", `gone-${tag}`, U.flow, JSON.stringify(goneRows)).run();
    const legacy = await json(await call(U.flow, "GET", `/v1/templates/gone-${tag}`));
    const [g0, g1] = legacy.exercises as { name: string; missing: boolean; primaryMuscle: string | null }[];
    check(g0?.missing === true && g0.name === "Retired Lift" && g0.primaryMuscle === null && g1?.missing === false && g1.name === "Barbell Bench Press", "read: missing lift keeps snapshot name + missing: true; live lift gets catalog name");
    const keep = await call(U.flow, "PUT", `/v1/templates/gone-${tag}`, { name: "Legacy", version: 1, exercises: goneRows.map(({ name: _n, ...r }) => r) });
    check(keep.status === 200 && (await json(keep)).exercises[0].missing === true, "PUT keeping the missing row unchanged → 200");
    const swapGone = await call(U.flow, "PUT", `/v1/templates/gone-${tag}`, { name: "Legacy", version: 2, exercises: [{ ...ex("another_gone"), id: "tx_gone0000000" }] });
    const newGone = await call(U.flow, "PUT", `/v1/templates/gone-${tag}`, { name: "Legacy", version: 2, exercises: [ex("retired_lift")] });
    check(swapGone.status === 400 && newGone.status === 400, "PUT changing to another unknown id / adding it fresh → 400", `${swapGone.status}/${newGone.status}`);
    const goneStart = await call(U.flow, "POST", "/v1/workouts/sessions", { templateId: `gone-${tag}` });
    check(goneStart.status === 201, "start a template with a missing lift → 201 (HUD shows the snapshot name)");

    // --- Pro lapses after saving AI templates: still usable + editable ------------------------
    const aiT = await json(await call(U.pro, "POST", "/v1/templates", { name: "Volt push", source: "ai", exercises: [ex("bench_press")] }));
    await sql("UPDATE entitlements SET status = 'expired', expires_at = ?2 WHERE user_id = ?1", U.pro, Date.now() - 1000).run();
    const lapsedGet = await call(U.pro, "GET", `/v1/templates/${aiT.id}`);
    const lapsedPut = await call(U.pro, "PUT", `/v1/templates/${aiT.id}`, { name: "Volt push 2", version: 1, exercises: [ex("bench_press", { sets: 4 })] });
    const lapsedStart = await call(U.pro, "POST", "/v1/workouts/sessions", { templateId: aiT.id });
    check(aiT.source === "ai" && lapsedGet.status === 200 && lapsedPut.status === 200 && lapsedStart.status === 201, "Pro lapsed: AI-sourced template still readable, editable, startable");
  } finally {
    await cleanupUsers(h, Object.values(U));
    await h.dispose();
  }
  const failures = failureCount();
  console.log(failures === 0 ? "\nassert-templates-flow: ok" : `\nassert-templates-flow: ${failures} failure(s)`);
  if (failures > 0) process.exit(1);
};

void run().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
