/**
 * AMI-228: `GET /v1/today` reports `missedYesterday` (Volt's sad pose on Today).
 * Pure rule + route checks on an in-memory D1.
 *   npm run test:missed-day -w @mirra/api
 */
import assert from "node:assert/strict";

import { TodayResponseSchema } from "@mirra/contracts";

import { createApp } from "../src/app";
import { createDb } from "../src/db";
import { attendanceDay } from "../src/db/schema";
import type { MirraEnv } from "../src/env";
import { addDays, clientDateOr } from "../src/lib/dates";
import { isMissedYesterday, plannedWorkoutOn } from "../src/services/missed-day";
import { createMemoryD1 } from "./lib/memory-d1";

// ── Pure rule ────────────────────────────────────────────────────────────────
const base = { plannedYesterday: true, workoutDoneYesterday: false, knownBeforeToday: true };
assert.equal(isMissedYesterday(base), true);
assert.equal(isMissedYesterday({ ...base, plannedYesterday: false }), false);
assert.equal(isMissedYesterday({ ...base, workoutDoneYesterday: true }), false);
assert.equal(isMissedYesterday({ ...base, knownBeforeToday: false }), false);
console.log("ok  isMissedYesterday: rest day, finished session and new account are not a miss");

const week = [
  { date: "2026-11-30", dayIndex: 0, workoutId: "w1" },
  { date: "2026-12-01", dayIndex: 1, workoutId: null },
  { date: "2026-12-06", dayIndex: 6, workoutId: "w2" },
];
assert.equal(plannedWorkoutOn(week, "2026-11-30"), true);
assert.equal(plannedWorkoutOn(week, "2026-12-01"), false);
// Stored week is old: the same weekday decides (Mon 7 Dec → Monday row, Sun 13 Dec → Sunday row).
assert.equal(plannedWorkoutOn(week, "2026-12-07"), true);
assert.equal(plannedWorkoutOn(week, "2026-12-13"), true);
assert.equal(plannedWorkoutOn(week, "2026-12-08"), false);
assert.equal(plannedWorkoutOn([], "2026-12-08"), false);
console.log("ok  plannedWorkoutOn: exact date, weekday fallback, empty plan");

// ── AMI-231: device date wins when valid; else the profile-timezone today ───────
assert.equal(clientDateOr("2026-12-04", "2026-12-03"), "2026-12-04");
assert.equal(clientDateOr(undefined, "2026-12-03"), "2026-12-03");
assert.equal(clientDateOr("", "2026-12-03"), "2026-12-03");
assert.equal(clientDateOr("2026-13-01", "2026-12-03"), "2026-12-03");
assert.equal(clientDateOr("2026-02-30", "2026-12-03"), "2026-12-03");
assert.equal(clientDateOr("12/04/2026", "2026-12-03"), "2026-12-03");
assert.equal(clientDateOr("2026-12-04T00:00", "2026-12-03"), "2026-12-03");
console.log("ok  clientDateOr: valid device date wins; missing / malformed / impossible → profile tz");

// ── Contract: old servers omit the field ─────────────────────────────────────
const legacy = TodayResponseSchema.parse({
  date: "2026-12-03",
  workout: null,
  day: null,
  fuel: { kcalTarget: 2000, kcalLogged: 0, kcalRemaining: 2000, proteinGTarget: 120, proteinGLogged: 0 },
  weekStrip: [],
  checkInDue: true,
  summary: null,
});
assert.equal(legacy.missedYesterday, false);
console.log("ok  contract: missing field parses as false");

// ── Route ────────────────────────────────────────────────────────────────────
type Today = { missedYesterday: boolean; weekStrip: { date: string; kind: string }[]; workout: unknown };

const run = async () => {
  const { d1 } = createMemoryD1();
  const app = createApp();
  const env = { DB: d1, ALLOW_DEV_USER_HEADER: "true", MIRRA_ENV: "local" } as unknown as MirraEnv;
  const db = createDb(d1);
  const callAs = (user: string) => (method: string, path: string, body?: unknown) =>
    app.request(
      path,
      {
        method,
        headers: { "content-type": "application/json", "x-mirra-user-id": user },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      },
      env,
    );
  const today = async (user: string, date: string): Promise<Today> => {
    const res = await callAs(user)("GET", `/v1/today?date=${date}`);
    assert.equal(res.status, 200, `today ${res.status}`);
    return (await res.json()) as Today;
  };

  // No plan at all: never a miss, never an error.
  assert.equal((await today("missed-noplan", "2026-12-03")).missedYesterday, false);
  console.log("ok  no plan: false");

  const user = "missed-u1";
  const call = callAs(user);
  const onb = await call("PUT", "/v1/onboarding", {
    profile: { sex: "male", ageYears: 30, heightCm: 180, weightKg: 80, goalWeightKg: 76, pace: "steady", timezone: "UTC" },
    preferences: { primaryGoal: "lose_fat", experience: "months", trainDays: [1, 3, 5], sessionMinutes: 45, cuisineStyles: ["american"] },
  });
  assert.equal(onb.status, 200, `onboarding ${onb.status}`);
  const gen = await call("POST", "/v1/plans/generate", {});
  assert.ok(gen.status === 200 || gen.status === 201, `generate ${gen.status}`);

  const strip = (await today(user, "2026-12-03")).weekStrip;
  const liftIdx = strip.findIndex((d, i) => d.kind !== "rest" && i < strip.length - 1);
  const restIdx = strip.findIndex((d) => d.kind === "rest");
  assert.ok(liftIdx >= 0 && restIdx >= 0, "plan has a training day and a rest day");
  const lift = strip[liftIdx].date;
  const afterLift = addDays(lift, 1);
  const afterRest = addDays(strip[restIdx].date, 1);
  const seen = (localDate: string, workoutDone: boolean) =>
    db
      .insert(attendanceDay)
      .values({ userId: user, localDate, openedApp: true, workoutDone, opens: 1, firstSeenAt: new Date(), lastSeenAt: new Date() })
      .onConflictDoUpdate({ target: [attendanceDay.userId, attendanceDay.localDate], set: { workoutDone } });

  // New account: nothing recorded on or before the lift day.
  assert.equal((await today(user, afterLift)).missedYesterday, false);
  console.log("ok  new account (no history before today): false");

  // Seen three days before the lift day, nothing on the day itself: a miss.
  await seen(addDays(lift, -3), false);
  assert.equal((await today(user, afterLift)).missedYesterday, true);
  console.log("ok  planned day with no session: true");

  // Opened the app on the lift day but did not train: still a miss.
  await seen(lift, false);
  assert.equal((await today(user, afterLift)).missedYesterday, true);
  console.log("ok  opened the app but did not train: true");

  // Finished the session: not a miss. Retry gives the same answer (read-only).
  await seen(lift, true);
  assert.equal((await today(user, afterLift)).missedYesterday, false);
  assert.equal((await today(user, afterLift)).missedYesterday, false);
  console.log("ok  session finished: false, stable on retry");

  // Yesterday was a rest day: false whatever the history says.
  assert.equal((await today(user, afterRest)).missedYesterday, false);
  console.log("ok  yesterday was a rest day: false");

  // Travel: profile tz is UTC, device is a day ahead. Yesterday follows the device date.
  assert.equal((await today(user, addDays(afterLift, 1))).missedYesterday, false, "device day after: lift day is 2 days back");
  const bad = await callAs(user)("GET", "/v1/today?date=not-a-date");
  assert.equal(bad.status, 200, "malformed date falls back to the profile timezone, no 400");
  console.log("ok  device date drives yesterday; malformed date → 200 on profile tz");

  // Another user's history never leaks.
  assert.equal((await today("missed-other", afterLift)).missedYesterday, false);
  console.log("ok  other account: false");
};

run()
  .then(() => console.log("PASS missed-day"))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
