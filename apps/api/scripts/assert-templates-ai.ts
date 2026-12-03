/**
 * AMI-236 templates part 3: AI drafts. Pure (candidates, heuristic, chat detection) + LOCAL D1
 * (Pro gate before any provider call, dedupe, 2 credits, validation + heuristic fallback, the
 * plan-chat `template_draft` action). OpenAI stubbed and counted.
 *   npm run test:templates -w @mirra/api
 */
import { exerciseCountFor, pickHeuristicRows } from "../src/adapters/heuristic-template-generator";
import { libraryEntry, primaryMuscles } from "../src/lib/exercise-library";
import { detectTemplateRequest } from "../src/services/revise/template-action";
import { buildCandidates, kitOf } from "../src/services/template-candidates";
import { addUser, check, cleanupUsers, failureCount, installOpenAiStub, onboard, openHarness, restoreFetch, stub } from "./lib/templates-harness";

const tag = Date.now().toString(36);
const DAY = 86_400_000;
const U = {
  free: `ta-free-${tag}`,
  expired: `ta-expired-${tag}`,
  refunded: `ta-refunded-${tag}`,
  active: `ta-active-${tag}`,
  trial: `ta-trial-${tag}`,
  grace: `ta-grace-${tag}`,
};

const pure = () => {
  const hotel = buildCandidates({ focus: ["full_body"], kit: kitOf(["full_gym"], "hotel"), experience: "advanced" });
  check(hotel.length > 0 && hotel.every((c) => libraryEntry(c.id)!.equipment.every((k) => ["bodyweight", "dumbbells", "bands"].includes(k))), "hotel kit: only bodyweight / dumbbells / bands lifts");
  const beginner = buildCandidates({ focus: ["legs"], kit: kitOf([], null), experience: "beginner" });
  check(beginner.every((c) => (libraryEntry(c.id)!.level ?? "intermediate") === "beginner"), "beginner: no intermediate / advanced lifts");
  const knee = buildCandidates({ focus: ["legs"], kit: kitOf(["full_gym"], null), experience: "advanced", avoid: "bad knee" });
  check(knee.length >= 3 && !knee.some((c) => /lunge|jump|split squat|step.?up/i.test(c.name)), "avoid 'bad knee' drops lunges / jumps / split squats");
  const noBench = buildCandidates({ focus: ["push"], kit: kitOf(["full_gym"], null), experience: "advanced", avoidExerciseIds: ["bench_press"] });
  check(!noBench.some((c) => c.id === "bench_press") && noBench.length <= 80, "avoidExerciseIds respected; ≤ 80 candidates");
  check(noBench.every((c) => primaryMuscles(libraryEntry(c.id)!).some((m) => ["chest", "front_delts", "side_delts", "triceps"].includes(m))), "push focus → push-muscle candidates");
  const nothing = buildCandidates({ focus: ["legs"], kit: new Set(), experience: "beginner", avoid: "knee hip back jump squat lunge bridge raise" });
  check(nothing.length >= 3, `empty candidate set → bodyweight fallback (${nothing.length}), never empty`);

  check(exerciseCountFor(15) === 4 && exerciseCountFor(45) === 6 && exerciseCountFor(120) === 8, "heuristic count = clamp(round(min / 8), 4, 8)");
  const strength = pickHeuristicRows({ candidates: buildCandidates({ focus: ["full_body"], kit: kitOf(["full_gym"], null), experience: "advanced" }), durationMin: 60, goal: "strength", focus: ["full_body"] });
  check(strength.length === 8 && strength[0]!.sets === 5 && strength[0]!.repsMax === 5 && strength[0]!.restSec === 150, "strength: compound first at 5 x 3-5, rest 150", JSON.stringify(strength[0]));
  check(new Set(strength.map((r) => r.exerciseId)).size === strength.length, "heuristic never repeats a lift");

  const yes = [
    "make me a push workout",
    "Give me a quick 30 min hotel leg workout, bad knee",
    "build me a full body routine with dumbbells",
    "I want a glute day",
    "create a new upper body session",
  ];
  const no = [
    "Swap today's leg day",
    "make today's workout shorter",
    "move legs to friday",
    "add a core workout on saturday",
    "make me a meal plan",
    "Build a 3-day plan",
    "replace bench press with dumbbell press",
    "make my workout harder",
  ];
  for (const m of yes) check(detectTemplateRequest(m) !== null, `chat detects template ask: "${m}"`);
  for (const m of no) check(detectTemplateRequest(m) === null, `chat leaves plan edits alone: "${m}"`);
  const parsed = detectTemplateRequest("Give me a quick 30 min hotel leg workout, bad knee")!;
  check(parsed.durationMin === 30 && JSON.stringify(parsed.focus) === '["legs"]' && parsed.equipment?.includes("bodyweight") === true && /knee/.test(parsed.avoid ?? ""), "parsed: 30 min, legs, hotel kit, avoid knee", JSON.stringify(parsed));
};

const run = async () => {
  pure();
  installOpenAiStub();
  const h = await openHarness();
  const { call, json, d1 } = h;
  const sql = (q: string, ...args: unknown[]) => d1.prepare(q).bind(...args);
  const spent = async (u: string) => Number((await sql("SELECT spent FROM ai_credit_periods WHERE user_id = ?1", u).first<{ spent: number }>())?.spent ?? 0);
  const templateRows = async (u: string) => Number((await sql("SELECT count(*) n FROM workout_templates WHERE user_id = ?1", u).first<{ n: number }>())?.n ?? 0);
  const now = Date.now();
  try {
    await addUser(h, U.free);
    await addUser(h, U.expired, { status: "expired", expiresAt: now - DAY });
    await addUser(h, U.refunded, { status: "expired", expiresAt: now - 1000 });
    await addUser(h, U.active, { status: "active", expiresAt: now + 30 * DAY });
    await addUser(h, U.trial, { status: "trial", expiresAt: now + 3 * DAY });
    await addUser(h, U.grace, { status: "grace", expiresAt: now + 2 * DAY });
    await onboard(h, U.active);
    await onboard(h, U.free);

    // --- 8. gate: free / expired / refunded → 403 before any provider call or reservation -----
    const c0 = stub.calls;
    for (const u of [U.free, U.expired, U.refunded]) {
      const r = await call(u, "POST", "/v1/templates/ai", { focus: ["push"] });
      const b = await json(r);
      check(r.status === 403 && b.error?.code === "pro_required" && b.error?.paywall === true, `${u.split("-")[1]} /v1/templates/ai → 403 pro_required`);
      const bad = await call(u, "POST", "/v1/templates/ai", { focus: ["nope"] });
      check(bad.status === 403, `${u.split("-")[1]}: gate runs before Zod (bad body still 403)`);
      const chat = await call(u, "POST", "/v1/coach/revise", { message: "make me a push workout", dryRun: true });
      check(chat.status === 403, `${u.split("-")[1]}: chat template ask → 403`);
    }
    const holds = await sql("SELECT count(*) n FROM ai_credit_reservations WHERE user_id IN (?1, ?2, ?3)", U.free, U.expired, U.refunded).first<{ n: number }>();
    check(stub.calls === c0 && holds?.n === 0, "free / expired / refunded: 0 OpenAI calls, 0 reservations");

    // --- active: draft, 2 credits, nothing saved ------------------------------------------------
    const s0 = await spent(U.active);
    const key = { "Idempotency-Key": `tpl-ai:${tag}-1` };
    const a1 = await call(U.active, "POST", "/v1/templates/ai", { focus: ["push"], durationMin: 45 }, key);
    const d1Body = await json(a1);
    const draft = d1Body.draft as { name: string; source: string; exercises: { id: string; exerciseId: string; note: string | null; missing: boolean }[]; estimatedMin: number };
    check(a1.status === 200 && d1Body.generator === "openai" && d1Body.adjusted === 0 && draft.source === "ai" && draft.exercises.length === 5, "Pro draft → 200 openai, 5 rows, adjusted 0", JSON.stringify(d1Body).slice(0, 200));
    check(draft.exercises.every((e) => e.id.startsWith("tx_") && !e.missing && !/\p{Cc}/u.test(e.note ?? "")), "draft rows: temp ids, missing false, control chars stripped from notes");
    check((await spent(U.active)) === s0 + 2 && (await templateRows(U.active)) === 0, "charged 2 credits; nothing saved", `${s0} → ${await spent(U.active)}`);
    const usage = await sql("SELECT count(*) n FROM ai_usage_events WHERE user_id = ?1 AND feature = 'template_gen'", U.active).first<{ n: number }>();
    check(usage?.n === 1, "usage logged as template_gen");
    check(!/"request":"[^"]*ignore/.test(stub.lastUser) && stub.lastUser.includes('"candidates"'), "prompt carries candidates as JSON data");

    const c1 = stub.calls;
    const a2 = await json(await call(U.active, "POST", "/v1/templates/ai", { focus: ["push"], durationMin: 45 }, key));
    check(stub.calls === c1 && JSON.stringify(a2) === JSON.stringify(d1Body) && (await spent(U.active)) === s0 + 2, "duplicate tap (same key) → replay, charged once");
    stub.delayMs = 300;
    const pk = { "Idempotency-Key": `tpl-ai:${tag}-par` };
    const par = await Promise.all([call(U.active, "POST", "/v1/templates/ai", {}, pk), call(U.active, "POST", "/v1/templates/ai", {}, pk)]);
    stub.delayMs = 0;
    check(JSON.stringify(par.map((r) => r.status).sort()) === "[200,409]", "parallel duplicate → one 200, one 409", JSON.stringify(par.map((r) => r.status)));
    check((await spent(U.active)) === s0 + 4, "parallel pair charged once (2 credits)");

    for (const u of [U.trial, U.grace]) {
      const r = await call(u, "POST", "/v1/templates/ai", { focus: ["legs"] }, { "Idempotency-Key": `tpl-ai:${u}` });
      check(r.status === 200 && (await json(r)).generator === "openai" && (await spent(u)) === 2, `${u.split("-")[1]}: draft + 2 credits`);
    }

    // --- 9. validation + fallback ---------------------------------------------------------------
    stub.mode = "outside";
    const s1 = await spent(U.active);
    const out = await json(await call(U.active, "POST", "/v1/templates/ai", { focus: ["legs"] }, { "Idempotency-Key": `tpl-ai:${tag}-out` }));
    const ids = (out.draft?.exercises as { exerciseId: string }[]).map((e) => e.exerciseId);
    check(out.generator === "openai" && out.adjusted >= 2 && !ids.includes("bench_press") && !ids.includes("made_up") && new Set(ids).size === ids.length, "ids outside candidates replaced / dropped, adjusted counted", JSON.stringify(out).slice(0, 220));
    check(out.draft?.name === "Push day" && (await spent(U.active)) === s1 + 2, "control chars stripped from the name; still charged (valid draft)");
    for (const mode of ["invalid_json", "down", "too_few"] as const) {
      stub.mode = mode;
      const before = await spent(U.active);
      const r = await json(await call(U.active, "POST", "/v1/templates/ai", { focus: ["pull"] }, { "Idempotency-Key": `tpl-ai:${tag}-${mode}` }));
      const released = await sql("SELECT count(*) n FROM ai_credit_reservations WHERE user_id = ?1 AND status = 'held'", U.active).first<{ n: number }>();
      check(r.generator === "heuristic" && (r.draft?.exercises?.length ?? 0) >= 4 && (await spent(U.active)) === before && released?.n === 0, `${mode} → heuristic draft, hold released, no charge`, JSON.stringify(r).slice(0, 160));
    }
    stub.mode = "valid";
    const empty = await json(await call(U.active, "POST", "/v1/templates/ai", { focus: ["legs"], equipment: ["bodyweight"], experience: "beginner", avoid: "knee hip back jump squat lunge bridge raise" }, { "x-mirra-ai-mode": "heuristic" }));
    check((empty.draft?.exercises?.length ?? 0) >= 3 && empty.generator === "heuristic", "everything avoided → bodyweight fallback draft, never empty");
    const badBody = await call(U.active, "POST", "/v1/templates/ai", { focus: ["nope"], durationMin: 500 });
    check(badBody.status === 400, "Pro + bad body → 400");

    // daily cap reached → canSpend false → heuristic, not charged
    await sql("INSERT INTO ai_usage_daily (user_id, day, feature, calls, total_tokens, estimated_micros) VALUES (?1, ?2, 'template_gen', 20, 0, 0) ON CONFLICT(user_id, day, feature) DO UPDATE SET calls = 20", U.grace, new Date().toISOString().slice(0, 10)).run();
    const g0 = await spent(U.grace);
    const capped = await json(await call(U.grace, "POST", "/v1/templates/ai", { focus: ["core"] }, { "Idempotency-Key": `tpl-ai:${tag}-cap` }));
    check(capped.generator === "heuristic" && (await spent(U.grace)) === g0, "20 drafts today → heuristic, no charge");

    // --- plan chat: typed ask → template_draft action ------------------------------------------
    const cs = await spent(U.active);
    const chat = await call(U.active, "POST", "/v1/coach/revise", { message: "make me a 30 min push workout", dryRun: true }, { "Idempotency-Key": `chat-${tag}` });
    const cb = await json(chat);
    check(chat.status === 200 && cb.action?.kind === "template_draft" && cb.action.draft?.exercises?.length >= 3 && cb.items?.length === 0 && cb.draftId === null, "chat 'make me a push workout' → template_draft action, no plan edit", JSON.stringify(cb).slice(0, 220));
    check(cb.action?.generator === "openai" && (await spent(U.active)) === cs + 2 && (await templateRows(U.active)) === 0, "chat draft charged 2 credits (template_gen); nothing saved");
    const drafts = await sql("SELECT count(*) n FROM revise_drafts WHERE user_id = ?1", U.active).first<{ n: number }>();
    check(drafts?.n === 0, "no plan revise draft written");
    const save = await call(U.active, "POST", "/v1/templates", { name: cb.action.draft.name, source: "ai", exercises: cb.action.draft.exercises.map(({ exerciseId, sets, repsMin, repsMax, restSec, note }: Record<string, unknown>) => ({ exerciseId, sets, repsMin, repsMax, restSec, note })) });
    check(save.status === 201 && (await json(save)).source === "ai", "Save workout from the chat draft → 201 source ai");
    const edit = await json(await call(U.active, "POST", "/v1/coach/revise", { message: "swap bench press for dumbbell press", dryRun: true }));
    check(edit.action === undefined, "a normal plan edit has no action");
  } finally {
    restoreFetch();
    await cleanupUsers(h, Object.values(U));
    await h.dispose();
  }
  const failures = failureCount();
  console.log(failures === 0 ? "\nassert-templates-ai: ok" : `\nassert-templates-ai: ${failures} failure(s)`);
  if (failures > 0) process.exit(1);
};

void run().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
