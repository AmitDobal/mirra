import assert from "node:assert/strict";
import { test } from "node:test";

import { avoidOther, hasAvoid, hasPhrase, setAvoidOther, toggleAvoid, togglePhrase } from "./chip-text";
import { burnView, fuelView, lookView, rhythmView, targetView, weekView } from "./reflect/reflect-model";

const CHIPS = ["Peanuts", "Shellfish", "Tree nuts"];

test("avoid chips build the existing foodsToAvoid string", () => {
  let foods = toggleAvoid("", "Peanuts");
  foods = toggleAvoid(foods, "Tree nuts");
  assert.equal(foods, "peanuts, tree nuts");
  assert.ok(hasAvoid(foods, "Peanuts"));
  foods = setAvoidOther(foods, CHIPS, "kiwi");
  assert.equal(foods, "peanuts, tree nuts, kiwi");
  assert.equal(avoidOther(foods, CHIPS), "kiwi");
  assert.equal(toggleAvoid(foods, "Peanuts"), "tree nuts, kiwi");
  assert.equal(setAvoidOther(foods, CHIPS, ""), "peanuts, tree nuts");
});

test("lifestyle chips append phrases to the notes and remove them cleanly", () => {
  let notes = togglePhrase("", "Desk job.");
  notes = togglePhrase(notes, "Night owl.");
  assert.equal(notes, "Desk job. Night owl.");
  assert.ok(hasPhrase(notes, "Night owl."));
  assert.equal(togglePhrase(notes, "Desk job."), "Night owl.");
  assert.equal(togglePhrase("Bad knee.", "Desk job."), "Bad knee. Desk job.");
});

test("R0 rhythm and R4 week come from the answers", () => {
  const days = [true, false, true, false, true, false, false];
  assert.deepEqual(rhythmView({ trainingDays: days }), { big: "3 days", line: "a week to start. Tweak anytime." });
  assert.deepEqual(weekView({ trainingDays: [true, true, false, true, true, false, false], sessionMinutes: 45 }), {
    big: "180 min a week",
    line: "4 workouts, 45 min each.",
  });
});

test("R1 burn: Mifflin-St Jeor from the contracts engine, rounded to 10", () => {
  // female 29, 168 cm, 72 kg: 720 + 1050 − 145 − 161 = 1464 → 1,460
  assert.equal(burnView({ sex: "female", age: 29, heightCm: 168, weightKg: 72 }).big, "1,460 kcal");
});

test("R2 target: date + delta, hold band, or skipped", () => {
  const p = { direction: "down" as const, band: { optimistic: null, expected: "2027-02-25", conservative: null, weeksExpected: 16 } };
  const v = targetView({ goalWeightKg: 66, weightKg: 72, weightUnit: "kg", pace: "steady" }, p);
  assert.equal(v.big, "Feb 25");
  assert.equal(v.line, "Projected for −6 kg, steady pace.");
  const skipped = targetView({ goalWeightKg: null, weightKg: 72, weightUnit: "kg", pace: "steady" }, p);
  assert.equal(skipped.big, "Steady");
  const hold = targetView({ goalWeightKg: 72, weightKg: 72, weightUnit: "kg", pace: "steady" }, { ...p, direction: "hold" });
  assert.equal(hold.line, "Same scale. New shape.");
  assert.match(hold.big, /^±/);
});

test("R3 look and R5 fuel echo picks, with fallbacks", () => {
  assert.equal(lookView({ focusAreas: ["legs", "core", "arms"] }).big, "Legs · Core · Arms");
  assert.equal(lookView({ focusAreas: [] }).big, "Balanced");
  assert.deepEqual(fuelView({ diet: ["high_protein"], foodsToAvoid: "peanuts" }), {
    big: "High protein",
    line: "No peanuts. Noted.",
  });
  assert.equal(fuelView({ diet: ["no_preference"], foodsToAvoid: "" }).big, "Anything goes");
});
