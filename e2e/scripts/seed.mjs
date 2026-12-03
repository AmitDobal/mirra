#!/usr/bin/env node
/**
 * Seed an E2E user on the local Worker (dev header auth, heuristic AI): onboarded, entitled,
 * every weekday a training day (so "today" always has a workout), alerts soft-ask dismissed.
 *
 *   node e2e/scripts/seed.mjs --api http://127.0.0.1:8899 --user e2e-123 [--sex female]
 */
import { parseArgs } from "node:util";

/** `sex`: profile sex of the seeded user (AMI-233: `female` for the sex-aware imagery sweep). */
export const seed = async ({ api, user, sex = "male", log = console.log }) => {
  const BASE = api.replace(/\/$/, "");
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const call = async (method, path, body) => {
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
  await call("POST", "/v1/credits/dev/entitlement", { status: "active" });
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
  log(`seeded ${user} (sex ${sex}, tz ${tz}, today: ${workout})`);
  return { workout };
};

if (import.meta.url === `file://${process.argv[1]}`) {
  const { values } = parseArgs({
    options: {
      api: { type: "string", default: process.env.E2E_API_URL ?? "http://127.0.0.1:8787" },
      user: { type: "string", default: process.env.E2E_USER_ID ?? `e2e-${Date.now()}` },
      sex: { type: "string", default: "male" },
    },
  });
  await seed(values);
}
