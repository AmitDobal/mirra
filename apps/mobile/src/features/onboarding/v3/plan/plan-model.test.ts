import assert from "node:assert/strict";
import { test } from "node:test";

import { baselineOnNext, baselineShown, baselineStartLift, sessionArc, weekView } from "../training/training-model";
import { AVOID_WORDS, avoidEcho, fuelTargets, fuelView, toggleDietPick } from "./plan-model";

test("diet: Anything is exclusive both ways", () => {
  assert.deepEqual(toggleDietPick(["high_protein", "halal"], "no_preference"), ["no_preference"]);
  assert.deepEqual(toggleDietPick(["no_preference"], "vegan"), ["vegan"]);
  assert.deepEqual(toggleDietPick(["vegan"], "gluten_free"), ["vegan", "gluten_free"]);
  assert.deepEqual(toggleDietPick(["vegan", "gluten_free"], "vegan"), ["gluten_free"]);
});

test("avoid words cover the guard's single-ingredient options (pork, beef) and never Other", () => {
  assert.ok(AVOID_WORDS.includes("pork"));
  assert.ok(AVOID_WORDS.includes("beef"));
  assert.ok(AVOID_WORDS.includes("tree nuts"));
  assert.ok(!AVOID_WORDS.includes("other"));
  assert.ok(AVOID_WORDS.every((w) => w === w.toLowerCase()));
});

test("R5: first real diet + avoid echo, fallbacks", () => {
  assert.deepEqual(fuelView({ diet: ["high_protein"], foodsToAvoid: "peanuts" }), {
    big: "High protein",
    line: "No peanuts. Noted.",
  });
  assert.deepEqual(fuelView({ diet: ["no_preference"], foodsToAvoid: "" }), {
    big: "Anything goes",
    line: "Everything's on the menu.",
  });
  assert.equal(fuelView({ diet: ["vegan"], foodsToAvoid: "" }).line, "Nothing off the menu.");
  assert.equal(fuelView({ diet: [], foodsToAvoid: "pork" }).big, "Anything goes");
  assert.equal(avoidEcho("peanuts, Kiwi, "), "peanuts, kiwi");
});

test("R5 targets: engine kcal (rounded, floored) + protein band; null without a hint", () => {
  assert.deepEqual(fuelTargets({ sex: "female", weightKg: 70 }, 1834), { kcal: 1830, proteinG: 135 });
  assert.deepEqual(fuelTargets({ sex: "male", weightKg: 80 }, 1200), { kcal: 1400, proteinG: 145 });
  assert.equal(fuelTargets({ sex: null, weightKg: 70 }, null), null);
});

test("R4: days × minutes split into number + unit", () => {
  const v = weekView({ trainingDays: [true, false, true, false, true, true, false], sessionMinutes: 45 });
  assert.equal(v.minutes, 180);
  assert.equal(v.unit, "min a week");
  assert.equal(v.line, "4 workouts, 45 min each.");
});

test("session ring share and baseline Next keeps what is shown", () => {
  assert.equal(sessionArc(45), 0.75);
  assert.equal(sessionArc(60), 1);
  const shown = baselineShown(null, "back_squat", "lb");
  assert.equal(shown.reps, 5);
  assert.deepEqual(baselineOnNext(null, "back_squat", "lb"), [shown]);
  const saved = [{ lift: "deadlift" as const, weightKg: 140, reps: 3 }];
  assert.deepEqual(baselineOnNext(saved, "bench_press", "kg"), saved);
  assert.equal(baselineStartLift(saved), "deadlift");
  assert.equal(baselineStartLift(null), "bench_press");
});
