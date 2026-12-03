#!/usr/bin/env node
/**
 * Seed an E2E user on the local Worker (dev header auth, heuristic AI): onboarded, entitled,
 * every weekday a training day (so "today" always has a workout), alerts soft-ask dismissed.
 *
 *   node e2e/scripts/seed.mjs --api http://127.0.0.1:8899 --user e2e-123 [--sex female]
 *   node e2e/scripts/seed.mjs --user e2e-123 --free     # same user, no entitlement (r6: free in app)
 */
import { parseArgs } from "node:util";

/** JSON call as `user` (dev header auth). Throws on a non-2xx answer. */
const caller = (api, user) => {
  const BASE = api.replace(/\/$/, "");
  return async (method, path, body) => {
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers: { "content-type": "application/json", "x-mirra-user-id": user },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`seed ${method} ${path} failed ${res.status}: ${text.slice(0, 200)}`);
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  };
};

/**
 * Flip the seeded user between Pro (`active`) and free (`expired`). A free account still gets
 * into the tabs (AMI-238); only AI is locked.
 */
export const setTier = async ({ api, user, free, log = console.log }) => {
  await caller(api, user)("POST", "/v1/credits/dev/entitlement", { status: free ? "expired" : "active" });
  log(`${user} is now ${free ? "free" : "Pro"}`);
};

/** `sex`: profile sex of the seeded user (AMI-233: `female` for the imagery sweep). `free`: no entitlement (AMI-238). */
export const seed = async ({ api, user, sex = "male", free = false, log = console.log }) => {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const call = caller(api, user);

  await call("PUT", "/v1/onboarding", {
    reset: true,
    profile: { sex, ageYears: 28, heightCm: 175, weightKg: 76, goalWeightKg: 79, timezone: tz },
    preferences: {
      primaryGoal: "build_muscle",
      experience: "months",
      equipment: ["full_gym"],
      trainDays: [1, 2, 3, 4, 5, 6, 7],
      sessionMinutes: 45,
      dietTags: ["high_protein"],
      cuisineStyles: ["american"],
      foodsAvoid: null,
    },
  });
  await call("POST", "/v1/credits/dev/entitlement", { status: free ? "expired" : "active" });
  // The one-time Today alerts sheet is a Modal whose backdrop hides Today from accessibility.
  await call("PATCH", "/v1/notification-prefs", { softAskDismissed: true });

  const gen = await call("POST", "/v1/plans/generate", {});
  const jobId = gen?.jobId ?? gen?.job?.id;
  for (let i = 0; i < 90 && jobId; i++) {
    const job = await call("GET", `/v1/plans/jobs/${jobId}`);
    const status = job?.status ?? job?.job?.status;
    if (status === "done" || status === "completed" || status === "succeeded") break;
    if (status === "failed" || status === "error") throw new Error(`seed: plan job ${status}`);
    await new Promise((r) => setTimeout(r, 1000));
  }
  const today = await call("GET", "/v1/today");
  const workout = today?.workout?.title ?? today?.workout?.name ?? null;
  if (!workout) throw new Error("seed: /v1/today has no workout");
  log(`seeded ${user} (sex ${sex}, ${free ? "free" : "Pro"}, tz ${tz}, today: ${workout})`);
  return { workout };
};

if (import.meta.url === `file://${process.argv[1]}`) {
  const { values } = parseArgs({
    options: {
      api: { type: "string", default: process.env.E2E_API_URL ?? "http://127.0.0.1:8787" },
      user: { type: "string", default: process.env.E2E_USER_ID ?? `e2e-${Date.now()}` },
      sex: { type: "string", default: "male" },
      free: { type: "boolean", default: false },
    },
  });
  await seed(values);
}
