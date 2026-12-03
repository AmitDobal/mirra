/**
 * AMI-188 on LOCAL D1 (OpenAI stubbed): onboarding v2 fields persist, echo, and reach plans + coach.
 * Old body → columns null; full body → stored + GET /v1/me echo; male + cycleAware → null;
 * reset without v2 keys keeps them; PATCH /v1/me/profile rules; heuristic bench 80×8 → 72.5 kg;
 * check-in coach gets the cycle line only when on; train days still hold.
 *   npm run db:migrate:local -w @mirra/api   # once
 *   npm run test:onboarding-v2 -w @mirra/api
 */
import assert from "node:assert/strict";

import { getPlatformProxy } from "wrangler";

import { createApp } from "../src/app";
import type { MirraEnv } from "../src/env";
import { CYCLE_COACH_LINE } from "../src/lib/onboarding-v2";

const coachSystems: string[] = [];
const realFetch = globalThis.fetch;
globalThis.fetch = (async (url: RequestInfo | URL, init?: RequestInit) => {
  if (!String(url).includes("api.openai.com")) return realFetch(url, init);
  const body = JSON.parse(String(init?.body ?? "{}")) as { messages: { role: string; content: string }[] };
  const system = body.messages.find((m) => m.role === "system")?.content ?? "";
  if (system.includes("co-coach for lifters")) coachSystems.push(system);
  const content = system.includes("co-coach for lifters")
    ? JSON.stringify({ message: "Nice work today. How are you feeling?", rebuildSuggested: false })
    : JSON.stringify({ tags: [] });
  return new Response(JSON.stringify({ model: "stub", choices: [{ message: { content } }] }), { status: 200 });
}) as typeof fetch;

type Prefs = Record<string, unknown>;
const prefs = (extra: Prefs = {}) => ({
  primaryGoal: "lose_fat", experience: "months", equipment: ["full_gym"], trainDays: [1, 3, 5],
  sessionMinutes: 45, cuisineStyles: ["american"], foodsAvoid: null, trainerPersona: "honey", ...extra,
});
const body = (sex: string, extra: Prefs = {}, reset?: boolean) => ({
  profile: { sex, ageYears: 29, heightCm: 168, weightKg: 72, goalWeightKg: 65, pace: "steady", timezone: "UTC" },
  preferences: prefs(extra),
  ...(reset === undefined ? {} : { reset }),
});
const V2_FEMALE = { focusAreas: ["glutes", "legs", "core"], cycleAware: true, flowVersion: "onb-v2" };
const BASELINE = [{ lift: "bench_press", weightKg: 80, reps: 8 }, { lift: "back_squat", weightKg: 100, reps: 5 }];

const run = async () => {
  const proxy = await getPlatformProxy<MirraEnv>({ configPath: "wrangler.jsonc" });
  const base = { ...proxy.env, ALLOW_DEV_USER_HEADER: "true" } as MirraEnv;
  const heuristic = { ...base, AI_PROVIDER: "heuristic", OPENAI_API_KEY: undefined } as unknown as MirraEnv;
  const openai = { ...base, AI_PROVIDER: "openai", OPENAI_API_KEY: "stub" } as MirraEnv;
  const app = createApp();
  const tag = Date.now().toString(36);
  const users = { old: `v2-old-${tag}`, her: `v2-her-${tag}`, him: `v2-him-${tag}` };
  const call = (user: string, method: string, path: string, payload?: unknown, env = heuristic) =>
    app.request(
      path,
      { method, headers: { "content-type": "application/json", "x-mirra-user-id": user }, body: payload ? JSON.stringify(payload) : undefined },
      env,
    );
  const cols = (user: string) =>
    proxy.env.DB.prepare(
      "SELECT focus_areas_json f, cycle_aware c, strength_baseline_json b, flow_version v FROM preferences WHERE user_id = ?",
    )
      .bind(user)
      .first<{ f: string | null; c: number | null; b: string | null; v: string | null }>();
  const me = async (user: string) => ((await (await call(user, "GET", "/v1/me")).json()) as { preferences: Prefs }).preferences;

  try {
    // 1. Old client body: 200, every v2 column null, echo null.
    let res = await call(users.old, "PUT", "/v1/onboarding", body("female"));
    assert.equal(res.status, 200, await res.clone().text());
    assert.deepEqual(await cols(users.old), { f: null, c: null, b: null, v: null });
    const oldMe = await me(users.old);
    assert.equal(oldMe.focusAreas, null);
    assert.equal(oldMe.cycleAware, null);
    console.log("PASS  old body → 200, v2 columns null");

    // 2. Full v2 female body: stored and echoed by GET /v1/me.
    res = await call(users.her, "PUT", "/v1/onboarding", body("female", V2_FEMALE));
    assert.equal(res.status, 200, await res.clone().text());
    assert.deepEqual(await cols(users.her), { f: '["glutes","legs","core"]', c: 1, b: null, v: "onb-v2" });
    const herMe = await me(users.her);
    assert.deepEqual(herMe.focusAreas, ["glutes", "legs", "core"]);
    assert.equal(herMe.cycleAware, true);
    assert.equal(herMe.flowVersion, "onb-v2");
    console.log("PASS  v2 female → stored + GET /v1/me echo");

    // 3. AMI-177 guard still holds; reset without v2 keys leaves the columns untouched.
    res = await call(users.her, "PUT", "/v1/onboarding", body("female"));
    assert.equal(res.status, 409);
    res = await call(users.her, "PUT", "/v1/onboarding", body("female", {}, true));
    assert.equal(res.status, 200);
    assert.equal((await cols(users.her))?.f, '["glutes","legs","core"]');
    assert.equal((await cols(users.her))?.c, 1);
    console.log("PASS  409 guard; reset with omitted v2 keys keeps them");

    // 4. Male + cycleAware true → stored null; baseline stored.
    res = await call(users.him, "PUT", "/v1/onboarding", body("male", {
      primaryGoal: "performance", experience: "y1_2", trainDays: [1, 2, 4, 5], sessionMinutes: 60,
      cycleAware: true, strengthBaseline: BASELINE, flowVersion: "onb-v2",
    }));
    assert.equal(res.status, 200, await res.clone().text());
    const him = await cols(users.him);
    assert.equal(him?.c, null);
    assert.deepEqual(JSON.parse(him?.b ?? "null"), BASELINE);
    assert.deepEqual((await me(users.him)).strengthBaseline, BASELINE);
    console.log("PASS  male + cycleAware → null; baseline stored + echoed");

    // 5. Heuristic plan: bench 80×8 → Start 72.5 kg; lifts only on Mon/Tue/Thu/Fri.
    res = await call(users.him, "POST", "/v1/plans/generate", {});
    assert.equal(res.status, 201, await res.clone().text());
    const ex = (
      await proxy.env.DB.prepare(
        "SELECT e.name n, e.cue c FROM workout_exercises e JOIN workouts w ON w.id = e.workout_id JOIN plans p ON p.id = w.plan_id WHERE p.user_id = ? AND p.status = 'ready'",
      ).bind(users.him).all<{ n: string; c: string | null }>()
    ).results;
    assert.ok(ex.some((e) => e.n === "Bench press" && e.c?.endsWith("Start 72.5 kg")), JSON.stringify(ex));
    assert.ok(ex.some((e) => e.n === "Back squat" && e.c?.endsWith("Start 85 kg")), JSON.stringify(ex));
    const lifts = (
      await proxy.env.DB.prepare(
        "SELECT d.day_index i FROM plan_days d JOIN plans p ON p.id = d.plan_id WHERE p.user_id = ? AND p.status = 'ready' AND d.kind = 'lift' ORDER BY d.day_index",
      ).bind(users.him).all<{ i: number }>()
    ).results.map((r) => r.i);
    assert.deepEqual(lifts, [0, 1, 3, 4]);
    console.log("PASS  heuristic plan: bench Start 72.5 kg, squat Start 85 kg, train days kept");

    // 6. Check-in coach: cycle line for her, not for him. AMI-224: the AI line is Pro-only.
    for (const u of [users.her, users.him]) {
      assert.equal((await call(u, "POST", "/v1/credits/dev/entitlement", { status: "active" })).status, 200);
    }
    res = await call(users.her, "POST", "/v1/check-ins", { localDate: "2026-11-05", status: "done" }, openai);
    assert.equal(res.status, 201);
    assert.ok(coachSystems.at(-1)?.includes(CYCLE_COACH_LINE), "her check-in coach gets the cycle line");
    res = await call(users.him, "POST", "/v1/check-ins", { localDate: "2026-11-05", status: "done" }, openai);
    assert.equal(res.status, 201);
    assert.ok(!coachSystems.at(-1)?.includes("cycle"), "his check-in coach has no cycle line");
    console.log("PASS  check-in coach: cycle line only for female + flag");

    // 7. PATCH /v1/me/profile: focus areas, male cycleAware ignored, sex change clears the flag.
    res = await call(users.him, "PATCH", "/v1/me/profile", { focusAreas: ["chest", "arms"], cycleAware: true });
    assert.equal(res.status, 200, await res.clone().text());
    let out = ((await res.json()) as { preferences: Prefs }).preferences;
    assert.deepEqual(out.focusAreas, ["chest", "arms"]);
    assert.equal(out.cycleAware, null);
    res = await call(users.her, "PATCH", "/v1/me/profile", { cycleAware: false });
    out = ((await res.json()) as { preferences: Prefs }).preferences;
    assert.equal(out.cycleAware, false);
    assert.deepEqual(out.focusAreas, ["glutes", "legs", "core"]);
    await call(users.her, "PATCH", "/v1/me/profile", { cycleAware: true });
    res = await call(users.her, "PATCH", "/v1/me/profile", { sex: "unspecified" });
    out = ((await res.json()) as { preferences: Prefs }).preferences;
    assert.equal(out.cycleAware, null);
    res = await call(users.her, "PATCH", "/v1/me/profile", { focusAreas: ["glutes", "legs", "core", "arms"] });
    assert.equal(res.status, 400);
    res = await call(users.her, "PATCH", "/v1/me/profile", { focusAreas: null });
    assert.equal(((await res.json()) as { preferences: Prefs }).preferences.focusAreas, null);
    console.log("PASS  PATCH /v1/me/profile: focus + cycle rules, max 3, null clears");
  } finally {
    for (const u of Object.values(users)) await proxy.env.DB.prepare("DELETE FROM users WHERE id = ?").bind(u).run();
    await proxy.dispose();
  }
  console.log("\nonboarding v2 (D1): all passed");
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
