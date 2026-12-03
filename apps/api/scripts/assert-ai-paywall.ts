/**
 * AMI-224 hard AI paywall, end to end on LOCAL D1 (OpenAI stubbed and counted).
 *   npm run db:migrate:local -w @mirra/api   # once
 *   npm run test:ai-paywall -w @mirra/api
 * Covers: free / expired / late-expiry / refunded / admin-bonus-free → 403 pro_required on every
 * AI endpoint with zero provider calls; trial / active / grace → AI; deterministic onboarding
 * preview; personalise once per week; dedupe (replay, charged once, 409 while running, failure
 * clears the claim); free credits 0; voice text-only; check-in without the AI line.
 */
import { getPlatformProxy } from "wrangler";

import { createApp } from "../src/app";
import { createDb } from "../src/db";
import type { MirraEnv } from "../src/env";
import { ABS_MONTHLY_CREDITS, DEFAULT_MONTHLY_GRANT, MONTHLY_ACTION_CAPS } from "../src/lib/ai-credits";
import { proRequired } from "../src/lib/errors";
import { withAiDedupe } from "../src/services/ai-dedupe";

let failures = 0;
const check = (ok: boolean, label: string, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${ok || !detail ? "" : `  - ${detail}`}`);
  if (!ok) failures += 1;
};

let openAiCalls = 0;
const weekReply = (user: string) => {
  const weekStart = /"weekStart":"(\d{4}-\d{2}-\d{2})"/.exec(user)?.[1] ?? "2026-11-30";
  const d = (i: number) => new Date(Date.parse(`${weekStart}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10);
  return {
    summary: { kcalTarget: 2300, proteinG: 170, carbsG: 250, fatG: 70, outcomeLine: "A steady week." },
    days: Array.from({ length: 7 }, (_, i) => (i % 2 === 0 ? { dayIndex: i, date: d(i), kind: "lift", label: `S${i}`, workoutIndex: i / 2 } : { dayIndex: i, date: d(i), kind: "rest" })),
    workouts: [0, 1, 2, 3].map((w) => ({ title: `Session ${w}`, durationMin: 45, exercises: [{ name: "Back squat", targetSets: 3, targetReps: "6-8" }] })),
  };
};
const realFetch = globalThis.fetch;
globalThis.fetch = (async (url: RequestInfo | URL, init?: RequestInit) => {
  if (!String(url).includes("api.openai.com")) return realFetch(url, init);
  openAiCalls += 1;
  const body = JSON.parse(String(init?.body ?? "{}")) as { messages: { role: string; content: string }[] };
  const system = body.messages.find((m) => m.role === "system")?.content ?? "";
  const user = body.messages.find((m) => m.role === "user")?.content ?? "";
  const content = system.includes("building a highly personalized week")
    ? JSON.stringify(weekReply(user))
    : JSON.stringify({ message: "Twenty minutes today, then call it.", rebuildSuggested: false });
  return new Response(JSON.stringify({ model: "stub", choices: [{ message: { content } }], usage: { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120 } }), { status: 200 });
}) as typeof fetch;

const tag = Date.now().toString(36);
const U = {
  free: `pw-free-${tag}`,
  trial: `pw-trial-${tag}`,
  active: `pw-active-${tag}`,
  grace: `pw-grace-${tag}`,
  expired: `pw-expired-${tag}`,
  late: `pw-late-${tag}`,
  refunded: `pw-refunded-${tag}`,
  bonus: `pw-bonus-${tag}`,
};

const run = async () => {
  check(DEFAULT_MONTHLY_GRANT.free === 0 && ABS_MONTHLY_CREDITS.free === 0, "free grant and ceiling are 0");
  check(Object.values(MONTHLY_ACTION_CAPS.free).every((n) => n === 0), "free action caps are 0");
  const e = proRequired("coach");
  check(e.status === 403 && e.code === "pro_required" && e.details?.paywall === true, "pro_required = 403 + paywall flag");

  const proxy = await getPlatformProxy<MirraEnv>({ configPath: "wrangler.jsonc" });
  const d1 = proxy.env.DB;
  const db = createDb(d1);
  const env = { ...proxy.env, ALLOW_DEV_USER_HEADER: "true", MIRRA_ENV: "local", OPENAI_API_KEY: "stub", AI_PROVIDER: "openai", AI_CREDITS_MODE: "enforce", ELEVENLABS_API_KEY: "" } as MirraEnv;
  const app = createApp();
  const call = (user: string, method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
    app.request(path, { method, headers: { "content-type": "application/json", "x-mirra-user-id": user, ...headers }, body: body ? JSON.stringify(body) : undefined }, env);
  const json = async (r: Response) => (await r.json().catch(() => ({}))) as Record<string, unknown> & { error?: { code?: string; paywall?: boolean } };
  const now = Date.now();
  const DAY = 86_400_000;
  const ent = async (u: string, status: string, expiresAt: number | null) =>
    d1.prepare("INSERT INTO entitlements (user_id, status, product_id, expires_at, updated_at) VALUES (?1, ?2, 'mirra_pro', ?3, ?4)").bind(u, status, expiresAt, now).run();
  const onboard = async (u: string) => {
    const r = await call(u, "PUT", "/v1/onboarding", {
      profile: { sex: "female", ageYears: 31, heightCm: 168, weightKg: 76, goalWeightKg: 70, pace: "steady", timezone: "UTC" },
      preferences: { primaryGoal: "lose_fat", experience: "months", equipment: ["full_gym"], trainDays: [1, 3, 5], sessionMinutes: 45, cuisineStyles: ["other"], foodsAvoid: null, trainerPersona: "wit" },
    });
    if (r.status !== 200) throw new Error(`onboarding ${u}: ${r.status} ${await r.text()}`);
  };

  try {
    for (const u of Object.values(U)) await d1.prepare("INSERT INTO users (id) VALUES (?1)").bind(u).run();
    await ent(U.trial, "trial", now + 3 * DAY);
    await ent(U.active, "active", now + 30 * DAY);
    await ent(U.grace, "grace", now + 2 * DAY);
    await ent(U.expired, "expired", now - DAY);
    await ent(U.late, "active", now - 60_000); // EXPIRATION webhook never arrived
    await ent(U.refunded, "expired", now - 1_000); // CANCELLATION with refund time in the past
    await d1.prepare("INSERT INTO ai_credit_periods (user_id, period, admin_bonus, updated_at) VALUES (?1, ?2, 50, ?3)").bind(U.bonus, new Date().toISOString().slice(0, 7), now).run();
    await onboard(U.free);
    await onboard(U.active);

    // --- free user: every AI endpoint refuses before any provider call -----------------------
    const gated: [string, string, unknown, Record<string, string>?][] = [
      ["POST", "/v1/coach/advise", { readiness: "push" }],
      ["POST", "/v1/coach/advise", { readiness: "rest" }, { "x-mirra-ai-mode": "heuristic" }],
      ["POST", "/v1/coach/revise", { message: "Swap lunch for something lighter" }],
      ["POST", "/v1/meals/estimate", { description: "two eggs and toast" }],
      ["POST", "/v1/meal-plan/generate", { ai: true }],
      ["POST", "/v1/meal-plan/generate", { force: true }],
      ["POST", "/v1/meal-plan/day-x/rebalance", { reason: "manual" }],
      ["POST", "/v1/plans/generate", { personalize: true }],
      ["POST", "/v1/plans/rebuild/preview", { reason: "Missed session" }],
      ["POST", "/v1/recipe/meal-x/generate", undefined],
      ["POST", "/v1/recipe/chat", { mealId: "meal-x", message: "Can I use tofu?" }],
      // AMI-236: AI workout template drafts (route + the plan-chat typed ask).
      ["POST", "/v1/templates/ai", { focus: ["push"] }],
      ["POST", "/v1/templates/ai", { focus: ["push"] }, { "x-mirra-ai-mode": "heuristic" }],
      ["POST", "/v1/coach/revise", { message: "make me a push workout", dryRun: true }],
    ];
    const before = openAiCalls;
    for (const [method, path, body, headers] of gated) {
      for (const u of [U.free, U.expired, U.late, U.refunded, U.bonus]) {
        const r = await call(u, method, path, body, headers);
        const b = await json(r);
        if (r.status !== 403 || b.error?.code !== "pro_required" || b.error?.paywall !== true) {
          check(false, `${u.split("-")[1]} ${path} → 403 pro_required`, `${r.status} ${JSON.stringify(b).slice(0, 160)}`);
        }
      }
    }
    check(openAiCalls === before, `free/expired/late/refunded/bonus: ${gated.length} endpoints x 5 → 403, 0 OpenAI calls (${openAiCalls - before})`);

    // --- free: deterministic paths still work, $0 -------------------------------------------
    const gen = await call(U.free, "POST", "/v1/plans/generate", {});
    const job = await json(await call(U.free, "GET", `/v1/plans/jobs/${(await json(gen)).jobId}`));
    const freePlan = await d1.prepare("SELECT source, summary_json FROM plans WHERE user_id = ?1 AND status = 'ready'").bind(U.free).first<{ source: string; summary_json: string }>();
    check(gen.status === 201 && job.status === "done", "onboarding preview: generate → 201, job done", `${gen.status}/${job.status}`);
    check(freePlan?.source === "onboarding" && JSON.parse(freePlan.summary_json).generator === "heuristic", "preview plan is heuristic (source onboarding)", JSON.stringify(freePlan));
    const meal = await call(U.free, "POST", "/v1/meal-plan/generate", {});
    check(meal.status === 200, "free default meal plan → 200 (deterministic)", String(meal.status));
    const ci = await json(await call(U.free, "POST", "/v1/check-ins", { localDate: "2026-12-03", status: "done" }));
    check(ci.id !== undefined && ci.coachMessage === undefined, "free check-in saved without the AI coach line");
    const cue = await json(await call(U.free, "GET", "/v1/voice/cue/today?audio=1"));
    check(typeof cue.text === "string" && cue.audioBase64 === undefined, "free voice cue ?audio=1 → text only");
    const credits = await json(await call(U.free, "GET", "/v1/credits"));
    check(credits.tier === "free" && credits.granted === 0 && credits.remaining === 0, `free credits 0 (${credits.granted}/${credits.remaining})`);
    const bonus = await json(await call(U.bonus, "GET", "/v1/credits"));
    check(bonus.remaining === 50, "admin bonus shows on a free user (still locked by the gate)", String(bonus.remaining));
    check(openAiCalls === before, "free deterministic paths: 0 OpenAI calls", String(openAiCalls - before));

    // --- trial / active / grace: AI allowed ---------------------------------------------------
    for (const u of [U.trial, U.active, U.grace]) {
      const c0 = openAiCalls;
      const r = await call(u, "POST", "/v1/coach/advise", { readiness: "push", note: u });
      check(r.status === 200 && openAiCalls === c0 + 1, `${u.split("-")[1]}: coach advise → 200 + 1 OpenAI call`, `${r.status} calls+${openAiCalls - c0}`);
    }

    // --- personalise once per week ----------------------------------------------------------
    const p0 = openAiCalls;
    const p1 = await call(U.active, "POST", "/v1/plans/generate", { personalize: true }, { "Idempotency-Key": `p1-${tag}` });
    const proPlan = await d1.prepare("SELECT source FROM plans WHERE user_id = ?1 AND status = 'ready'").bind(U.active).first<{ source: string }>();
    check(p1.status === 201 && proPlan?.source === "personalized" && openAiCalls > p0, "Pro personalise → AI plan (source personalized)", `${p1.status} ${proPlan?.source}`);
    const p2c = openAiCalls;
    const p2 = await call(U.active, "POST", "/v1/plans/generate", { personalize: true }, { "Idempotency-Key": `p2-${tag}` });
    const p2job = await json(await call(U.active, "GET", `/v1/plans/jobs/${(await json(p2)).jobId}`));
    check(p2.status === 201 && p2job.status === "done" && openAiCalls === p2c, "second personalise same week → existing plan, 0 AI", `calls+${openAiCalls - p2c}`);

    // --- dedupe: identical retry replays, charged once --------------------------------------
    const spent = async () => Number((await d1.prepare("SELECT spent FROM ai_credit_periods WHERE user_id = ?1").bind(U.active).first<{ spent: number }>())?.spent ?? 0);
    const s0 = await spent();
    const c0 = openAiCalls;
    const body = { readiness: "rest", note: `dedupe-${tag}` };
    const a = await json(await call(U.active, "POST", "/v1/coach/advise", body));
    const b = await json(await call(U.active, "POST", "/v1/coach/advise", body));
    check(openAiCalls === c0 + 1 && JSON.stringify(a) === JSON.stringify(b), "identical retry within 60s → replay, 1 OpenAI call", `calls+${openAiCalls - c0}`);
    check((await spent()) === s0 + 1, "identical retry charged once", `${s0} → ${await spent()}`);
    const k1 = await call(U.active, "POST", "/v1/coach/advise", { readiness: "push" }, { "Idempotency-Key": `k-${tag}` });
    const c1 = openAiCalls;
    const k2 = await call(U.active, "POST", "/v1/coach/advise", { readiness: "push" }, { "Idempotency-Key": `k-${tag}` });
    check(k1.status === 200 && k2.status === 200 && openAiCalls === c1, "same Idempotency-Key → replay, 0 extra AI");

    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const first = withAiDedupe(db, { userId: U.active, feature: "coach", body: { held: tag } }, async () => {
      await gate;
      return { ok: 1 };
    });
    await new Promise((r) => setTimeout(r, 50));
    const dup = await withAiDedupe(db, { userId: U.active, feature: "coach", body: { held: tag } }, async () => ({ ok: 2 })).catch((err: { status?: number }) => err);
    release();
    await first;
    check((dup as { status?: number }).status === 409, "duplicate while the first runs → 409");
    let runs = 0;
    const failing = { userId: U.active, feature: "coach", body: { fail: tag } };
    await withAiDedupe(db, failing, async () => { runs += 1; throw new Error("provider down"); }).catch(() => undefined);
    const retried = await withAiDedupe(db, failing, async () => { runs += 1; return { ok: true }; });
    check(runs === 2 && retried.ok === true, "failed run clears the claim; retry runs");
  } finally {
    globalThis.fetch = realFetch;
    const ids = Object.values(U);
    for (const sql of [
      "DELETE FROM plan_days WHERE plan_id IN (SELECT id FROM plans WHERE user_id = ?1)",
      "DELETE FROM workout_exercises WHERE workout_id IN (SELECT w.id FROM workouts w JOIN plans p ON p.id = w.plan_id WHERE p.user_id = ?1)",
      "DELETE FROM workouts WHERE plan_id IN (SELECT id FROM plans WHERE user_id = ?1)",
      "DELETE FROM plan_jobs WHERE user_id = ?1",
      "DELETE FROM plans WHERE user_id = ?1",
      "DELETE FROM ai_credit_periods WHERE user_id = ?1",
      "DELETE FROM ai_credit_reservations WHERE user_id = ?1",
      "DELETE FROM ai_credit_ledger WHERE user_id = ?1",
      "DELETE FROM ai_usage_events WHERE user_id = ?1",
      "DELETE FROM ai_usage_daily WHERE user_id = ?1",
      "DELETE FROM users WHERE id = ?1",
    ]) {
      for (const u of ids) await d1.prepare(sql).bind(u).run().catch(() => undefined);
    }
    await proxy.dispose();
  }
  console.log(failures === 0 ? "\nassert-ai-paywall: ok" : `\nassert-ai-paywall: ${failures} failure(s)`);
  if (failures > 0) process.exit(1);
};

void run().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
