import assert from "node:assert/strict";
import { test } from "node:test";

import type { OnboardingWeekPlan } from "./types";
import { buildWeekRevealView } from "./week-reveal-view";

const w = (id: string, title: string, durationMin: number, n: number) => ({
  id,
  title,
  durationMin,
  focus: null,
  exercises: Array.from({ length: n }, (_, i) => ({ name: `E${i}`, targetSets: 3, targetReps: "8-10" })),
});
const workouts = [w("a", "Upper body", 45, 6), w("b", "Lower body", 45, 5), w("c", "Full body", 40, 5), w("d", "Arms", 30, 4)];
const lift = [true, false, true, false, true, true, false];
// Week of Mon Nov 9 2026.
const plan: OnboardingWeekPlan = {
  id: "p",
  version: 1,
  status: "active",
  weekStart: "2026-11-09",
  days: lift.map((l, i) => ({
    id: `d${i}`,
    dayIndex: i,
    date: `2026-11-${String(9 + i).padStart(2, "0")}`,
    kind: l ? "lift" : "rest",
    workout: l ? workouts[lift.slice(0, i).filter(Boolean).length] : null,
  })),
  workouts,
  source: "api",
} as unknown as OnboardingWeekPlan;

test("S12c: pills from the plan, first workout as hero, next two as rows", () => {
  const v = buildWeekRevealView(plan, []);
  assert.deepEqual(v.days.map((d) => `${d.letter}:${d.tag}`), ["M:Lift", "T:Rest", "W:Lift", "T:Rest", "F:Lift", "S:Lift", "S:Rest"]);
  assert.deepEqual(v.hero, { day: "Monday", title: "Upper body", meta: "45 min · 6 exercises" });
  assert.deepEqual(v.rows, [
    { id: "b", title: "Lower body", mins: "45 min" },
    { id: "c", title: "Full body", mins: "40 min" },
  ]);
});

test("S12c: no plan yet → picked days only, no invented workouts", () => {
  const v = buildWeekRevealView(null, [false, true, false, true, false, false, false]);
  assert.deepEqual(v.days.map((d) => d.lift), [false, true, false, true, false, false, false]);
  assert.equal(v.hero, null);
  assert.deepEqual(v.rows, []);
});
