import assert from "node:assert/strict";
import { test } from "node:test";

import {
  anatomySexFor,
  clearBaseline,
  displayWeight,
  focusMuscles,
  formatWeight,
  goalClipFor,
  isQuizStep,
  quizHeaderFor,
  recoveryAsChip,
  startRow,
  stepReps,
  stepWeightKg,
  targetLayout,
  upsertBaseline,
} from "./quiz-v2-model";

const adult = { goal: "lose_fat" as const, sex: "female" as const, experience: "some_months" as const, age: 29 };

test("header shows only on quiz routes (not on give-backs)", () => {
  assert.equal(quizHeaderFor("welcome", adult), null);
  assert.equal(quizHeaderFor("generating", adult), null);
  assert.equal(quizHeaderFor("[id]", adult), null);
  assert.equal(quizHeaderFor(undefined, adult), null);
  const goal = quizHeaderFor("goal", adult);
  assert.deepEqual([goal?.index, goal?.total, goal?.section], [1, 20, "you"]);
  assert.ok(isQuizStep("strength-baseline"));
  assert.ok(isQuizStep("sex"));
  assert.ok(!isQuizStep("body-stats"));
  assert.ok(!isQuizStep("timeline"));
});

test("header re-totals when the goal changes (lose_fat 20 → consistent 16, adult female)", () => {
  assert.equal(quizHeaderFor("goal", adult)?.total, 20);
  assert.equal(quizHeaderFor("goal", { ...adult, goal: "consistent" })?.total, 16);
});

test("persona totals: strength 1–2y = 18 (baseline at 9, TRAINING), consistent minor = 14", () => {
  const strong = { goal: "performance" as const, sex: "male" as const, experience: "one_two_years" as const, age: 30 };
  const h = quizHeaderFor("strength-baseline", strong);
  assert.deepEqual([h?.index, h?.total, h?.section], [9, 18, "training"]);
  const teen = { goal: "consistent" as const, sex: "prefer_not" as const, experience: "new" as const, age: 16 };
  const t = quizHeaderFor("trainer", teen);
  assert.deepEqual([t?.index, t?.total, t?.section], [14, 14, "plan"]);
  assert.deepEqual(t?.sections.map((x) => x.done), [6, 4, 4]);
});

test("goal clip per goal, default build muscle", () => {
  assert.equal(goalClipFor("performance"), "goal-strength");
  assert.equal(goalClipFor("consistent"), "goal-consistency");
  assert.equal(goalClipFor(null), "goal-build-muscle");
});

test("target layout: hold hides pace + skip, mixed uses poster, minors lose aggressive", () => {
  assert.deepEqual(targetLayout("down", "female", "adult"), {
    hero: "photo",
    showPace: true,
    showSkip: true,
    showAggressive: true,
  });
  const hold = targetLayout("hold", "mixed", "adult");
  assert.equal(hold.hero, "poster");
  assert.equal(hold.showPace, false);
  assert.equal(hold.showSkip, false);
  assert.equal(targetLayout("down", "male", "minor").showAggressive, false);
});

test("baseline weight steps in user units and clamps", () => {
  assert.equal(stepWeightKg(80, 1, "kg"), 82.5);
  assert.equal(stepWeightKg(2.5, -1, "kg"), 2.5);
  assert.equal(stepWeightKg(500, 1, "kg"), 500);
  const lb = startRow("bench_press", "lb");
  assert.equal(displayWeight(lb.weightKg, "lb"), 135);
  assert.equal(displayWeight(stepWeightKg(lb.weightKg, 1, "lb"), "lb"), 140);
  assert.ok(stepWeightKg(2000, 1, "lb") <= 500);
  assert.equal(formatWeight(82.5, "kg"), "82.5");
  assert.equal(formatWeight(80, "kg"), "80");
});

test("reps stay 1..20", () => {
  assert.equal(stepReps(1, -1), 1);
  assert.equal(stepReps(20, 1), 20);
  assert.equal(stepReps(8, 1), 9);
});

test("baseline rows keep lift order; last clear → null", () => {
  let rows = upsertBaseline(null, startRow("deadlift", "kg"));
  rows = upsertBaseline(rows, startRow("bench_press", "kg"));
  assert.deepEqual(rows.map((r) => r.lift), ["bench_press", "deadlift"]);
  rows = upsertBaseline(rows, { lift: "bench_press", weightKg: 80, reps: 8 });
  assert.equal(rows.length, 2);
  assert.equal(rows[0]?.weightKg, 80);
  assert.deepEqual(clearBaseline(rows, "bench_press")?.map((r) => r.lift), ["deadlift"]);
  assert.equal(clearBaseline([startRow("deadlift", "kg")], "deadlift"), null);
});

test("focus areas light their muscles once, as primary", () => {
  const m = focusMuscles(["glutes", "legs"]);
  assert.ok(m.some((x) => x.id === "glutes"));
  assert.ok(m.some((x) => x.id === "quads"));
  assert.ok(m.every((x) => x.role === "primary"));
  assert.equal(new Set(m.map((x) => x.id)).size, m.length);
  assert.deepEqual(focusMuscles([]), []);
});

test("anatomy art + recovery chip rules", () => {
  assert.equal(anatomySexFor("female"), "female");
  assert.equal(anatomySexFor("prefer_not"), "male");
  assert.equal(recoveryAsChip("midlife"), true);
  assert.equal(recoveryAsChip("adult"), false);
});
