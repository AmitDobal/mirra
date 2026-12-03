/**
 * AMI-236 shared harness for `test:templates` (local D1 via getPlatformProxy, OpenAI stubbed and
 * counted). Same shape as assert-ai-paywall.ts.
 */
import { getPlatformProxy } from "wrangler";

import { createApp } from "../../src/app";
import { createDb, type AppDB } from "../../src/db";
import type { MirraEnv } from "../../src/env";

let failures = 0;
export const check = (ok: boolean, label: string, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${ok || !detail ? "" : `  - ${detail}`}`);
  if (!ok) failures += 1;
};
export const failureCount = () => failures;

/** What the stubbed OpenAI returns for the template prompt. */
export type StubMode = "valid" | "outside" | "invalid_json" | "down" | "too_few";
export const stub = { mode: "valid" as StubMode, calls: 0, lastUser: "", delayMs: 0 };

type StubCandidate = { id: string; primaryMuscle: string };
const templateReply = (user: string): string => {
  const payload = JSON.parse(user) as { candidates: StubCandidate[] };
  const ids = payload.candidates.map((c) => c.id);
  const row = (exerciseId: string) => ({ exerciseId, sets: 4, repsMin: 8, repsMax: 12, restSec: 90, note: "Brace \u0007hard" });
  if (stub.mode === "invalid_json") return "{not json";
  if (stub.mode === "too_few") return JSON.stringify({ name: "Tiny", exercises: [row("nope_1"), row("nope_2")] });
  if (stub.mode === "outside") {
    // bench_press is a real lift (chest); "made_up" is not in the library at all.
    return JSON.stringify({ name: "Push\u0000 day", exercises: [row(ids[0]!), row("bench_press"), row("made_up"), row(ids[1]!), row(ids[2]!), row(ids[0]!)] });
  }
  return JSON.stringify({ name: "Stub push day", exercises: ids.slice(0, 5).map(row) });
};

const realFetch = globalThis.fetch;
export const installOpenAiStub = () => {
  globalThis.fetch = (async (url: RequestInfo | URL, init?: RequestInit) => {
    if (!String(url).includes("api.openai.com")) return realFetch(url, init);
    stub.calls += 1;
    const body = JSON.parse(String(init?.body ?? "{}")) as { messages: { role: string; content: string }[] };
    const system = body.messages.find((m) => m.role === "system")?.content ?? "";
    const user = body.messages.find((m) => m.role === "user")?.content ?? "";
    stub.lastUser = user;
    if (stub.delayMs) await new Promise((r) => setTimeout(r, stub.delayMs));
    if (stub.mode === "down") return new Response(JSON.stringify({ error: { message: "down" } }), { status: 503 });
    const content = system.includes("drafting ONE gym workout")
      ? templateReply(user)
      : JSON.stringify({ message: "ok", rebuildSuggested: false });
    return new Response(JSON.stringify({ model: "stub", choices: [{ message: { content } }], usage: { prompt_tokens: 1800, completion_tokens: 600, total_tokens: 2400 } }), { status: 200 });
  }) as typeof fetch;
};
export const restoreFetch = () => {
  globalThis.fetch = realFetch;
};

export type Harness = {
  d1: D1Database;
  db: AppDB;
  env: MirraEnv;
  call: (user: string, method: string, path: string, body?: unknown, headers?: Record<string, string>) => Promise<Response>;
  json: (r: Response) => Promise<Record<string, any>>;
  dispose: () => Promise<void>;
};

export const openHarness = async (extraEnv: Partial<MirraEnv> = {}): Promise<Harness> => {
  const proxy = await getPlatformProxy<MirraEnv>({ configPath: "wrangler.jsonc" });
  const d1 = proxy.env.DB;
  const env = {
    ...proxy.env,
    ALLOW_DEV_USER_HEADER: "true",
    MIRRA_ENV: "local",
    OPENAI_API_KEY: "stub",
    AI_PROVIDER: "openai",
    AI_CREDITS_MODE: "enforce",
    ...extraEnv,
  } as MirraEnv;
  const app = createApp();
  const call = (user: string, method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
    Promise.resolve(
      app.request(
        path,
        { method, headers: { "content-type": "application/json", "x-mirra-user-id": user, ...headers }, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) },
        env,
      ),
    );
  const json = async (r: Response) => (await r.json().catch(() => ({}))) as Record<string, any>;
  return { d1, db: createDb(d1), env, call, json, dispose: () => proxy.dispose() };
};

export const addUser = async (h: Harness, id: string, ent?: { status: string; expiresAt: number }) => {
  await h.d1.prepare("INSERT INTO users (id) VALUES (?1)").bind(id).run();
  if (ent) {
    await h.d1
      .prepare("INSERT INTO entitlements (user_id, status, product_id, expires_at, updated_at) VALUES (?1, ?2, 'mirra_pro', ?3, ?4)")
      .bind(id, ent.status, ent.expiresAt, Date.now())
      .run();
  }
};

export const onboard = async (h: Harness, u: string) => {
  const r = await h.call(u, "PUT", "/v1/onboarding", {
    profile: { sex: "female", ageYears: 31, heightCm: 168, weightKg: 76, goalWeightKg: 70, pace: "steady", timezone: "UTC" },
    preferences: { primaryGoal: "build_muscle", experience: "y1_2", equipment: ["full_gym"], trainDays: [1, 3, 5], sessionMinutes: 45, cuisineStyles: ["other"], foodsAvoid: null, trainerPersona: "wit" },
  });
  if (r.status !== 200) throw new Error(`onboarding ${u}: ${r.status} ${await r.text()}`);
};

/** Remove every row the suites write for these users (FK cascade does the rest). */
export const cleanupUsers = async (h: Harness, ids: string[]) => {
  for (const sql of [
    "DELETE FROM plan_days WHERE plan_id IN (SELECT id FROM plans WHERE user_id = ?1)",
    "DELETE FROM workout_exercises WHERE workout_id IN (SELECT w.id FROM workouts w JOIN plans p ON p.id = w.plan_id WHERE p.user_id = ?1)",
    "DELETE FROM workouts WHERE plan_id IN (SELECT id FROM plans WHERE user_id = ?1)",
    "DELETE FROM plan_jobs WHERE user_id = ?1",
    "DELETE FROM plans WHERE user_id = ?1",
    "DELETE FROM rate_limits WHERE key = 'tpl_write:' || ?1",
    "DELETE FROM ai_credit_periods WHERE user_id = ?1",
    "DELETE FROM ai_credit_reservations WHERE user_id = ?1",
    "DELETE FROM ai_credit_ledger WHERE user_id = ?1",
    "DELETE FROM ai_usage_events WHERE user_id = ?1",
    "DELETE FROM ai_usage_daily WHERE user_id = ?1",
    "DELETE FROM users WHERE id = ?1",
  ]) {
    for (const u of ids) await h.d1.prepare(sql).bind(u).run().catch(() => undefined);
  }
};

/** A valid manual template body. */
export const body = (name = "Push A", ids: string[] = ["bench_press", "overhead_press", "push_up"]) => ({
  name,
  exercises: ids.map((exerciseId) => ({ exerciseId, sets: 3, repsMin: 8, repsMax: 12, restSec: 90 })),
});
