import assert from "node:assert/strict";
import { test } from "node:test";

import type { PlanDay } from "@/lib/api";

import {
  doneTitle,
  movesDone,
  nextSessionChip,
  recoveryHours,
  rpeTone,
  volumeText,
  weekdayOf,
} from "./complete-model";
import { loggedKey } from "./workout-volume";

const day = (i: number, date: string, title?: string): PlanDay => ({
  id: `d${i}`,
  dayIndex: i,
  date,
  kind: title ? "workout" : "rest",
  workout: title
    ? { id: `w${i}`, title, durationMin: 45, exercises: [] } as unknown as PlanDay["workout"]
    : null,
});

test("doneTitle uses the day title, falls back without a plan", () => {
  assert.equal(doneTitle("Push Day"), "Push Day done");
  assert.equal(doneTitle(""), "Workout done");
  assert.equal(doneTitle("No workout loaded"), "Workout done");
  assert.equal(doneTitle(undefined), "Workout done");
});

test("movesDone counts exercises with a logged set (zero sets = 0)", () => {
  assert.equal(movesDone({}), 0);
  const logged = {
    [loggedKey("bench", 1)]: { weightKg: 60, reps: 8 },
    [loggedKey("bench", 2)]: { weightKg: 60, reps: 8 },
    [loggedKey("pull-up#v2", 1)]: { weightKg: 0, reps: 10 },
  };
  assert.equal(movesDone(logged), 2);
});

test("volumeText: commas to 9,999, then k; lb converts; zero is 0", () => {
  assert.equal(volumeText(0, "kg"), "0");
  assert.equal(volumeText(4250, "kg"), "4,250");
  assert.equal(volumeText(12_345, "kg"), "12.3k");
  assert.equal(volumeText(100, "lb"), "221");
});

test("recoveryHours steps with RPE", () => {
  assert.equal(recoveryHours(null), 24);
  assert.equal(recoveryHours(4), 24);
  assert.equal(recoveryHours(7), 36);
  assert.equal(recoveryHours(9), 48);
});

test("weekdayOf reads the calendar date without timezone drift", () => {
  assert.equal(weekdayOf("2026-12-04"), "Fri");
  assert.equal(weekdayOf("2026-12-06T23:30:00Z"), "Sun");
  assert.equal(weekdayOf("soon"), null);
});

test("nextSessionChip skips rest days and the finished day; none = null", () => {
  const days = [day(0, "2026-12-02", "Push Day"), day(1, "2026-12-03"), day(2, "2026-12-04", "Pull Day")];
  assert.equal(nextSessionChip(days, 0), "Pull · Fri");
  assert.equal(nextSessionChip(days, 2), null);
  assert.equal(nextSessionChip([], 0), null);
  assert.equal(nextSessionChip([day(0, "x", "Push"), day(1, "bad", "Legs")], 0), "Legs");
});

test("rpeTone ramps lime up to the pick, pick is selected, rest off", () => {
  const tones = Array.from({ length: 10 }, (_, i) => rpeTone(i + 1, 7));
  assert.deepEqual(tones, ["lime50", "lime50", "lime50", "lime60", "lime80", "lime", "selected", "off", "off", "off"]);
  assert.ok(Array.from({ length: 10 }, (_, i) => rpeTone(i + 1, null)).every((t) => t === "off"));
  assert.equal(rpeTone(1, 1), "selected");
});
