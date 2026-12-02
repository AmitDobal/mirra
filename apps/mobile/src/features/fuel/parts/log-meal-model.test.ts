import assert from "node:assert/strict";
import { test } from "node:test";

import {
  clampAmount,
  isEmptyMeal,
  KCAL_MAX,
  mealName,
  mealTotals,
  parseAmount,
  savedLine,
  slotForHour,
  toggleAdd,
} from "./log-meal-model";

test("totals add quick adds and derive carbs/fat from kcal left after protein", () => {
  assert.deepEqual(mealTotals(400, 30, []), { kcal: 400, protein: 30, carbs: 39, fat: 14 });
  const t = mealTotals(400, 30, ["Whey Shake", "Greek Yogurt"]);
  assert.equal(t.kcal, 670);
  assert.equal(t.protein, 73);
});

test("protein-heavy meal never derives negative carbs or fat", () => {
  assert.deepEqual(mealTotals(100, 60, []), { kcal: 100, protein: 60, carbs: 0, fat: 0 });
});

test("unknown quick add names are ignored", () => {
  assert.deepEqual(mealTotals(0, 0, ["Steak"]), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
});

test("stepper clamp and typed parse", () => {
  assert.equal(clampAmount(-50, KCAL_MAX), 0);
  assert.equal(clampAmount(9999, KCAL_MAX), KCAL_MAX);
  assert.equal(clampAmount(Number.NaN, KCAL_MAX), 0);
  assert.equal(parseAmount("", KCAL_MAX), 0);
  assert.equal(parseAmount("5a2,0", KCAL_MAX), 520);
});

test("meal name: default when blank, `+ adds` with quick adds", () => {
  assert.equal(mealName("  ", []), "Manual meal");
  assert.equal(mealName("Dal rice", []), "Dal rice");
  assert.equal(mealName("Dal rice", ["Whey Shake"]), "Dal rice + adds");
});

test("toggle quick add", () => {
  assert.deepEqual(toggleAdd([], "Whey Shake"), ["Whey Shake"]);
  assert.deepEqual(toggleAdd(["Whey Shake"], "Whey Shake"), []);
});

test("empty meal blocks save; saved line shows derived macros", () => {
  assert.equal(isEmptyMeal(mealTotals(0, 0, [])), true);
  assert.equal(isEmptyMeal(mealTotals(0, 5, [])), false);
  assert.equal(savedLine({ kcal: 400, protein: 30, carbs: 39, fat: 14 }), "30g P · 39g C · 14g F");
});

test("default slot follows the clock", () => {
  assert.equal(slotForHour(7), "Breakfast");
  assert.equal(slotForHour(13), "Lunch");
  assert.equal(slotForHour(19), "Dinner");
  assert.equal(slotForHour(23), "Snack");
  assert.equal(slotForHour(2), "Snack");
});
