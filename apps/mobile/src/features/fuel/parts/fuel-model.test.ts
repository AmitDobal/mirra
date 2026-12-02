import assert from "node:assert/strict";
import { test } from "node:test";

import { heroTitle, heroView, planCount, railBadge, shouldAnimateToday, waterView } from "./fuel-model";

test("empty day: full target left, empty ring", () => {
  const h = heroView(0, 2800);
  assert.deepEqual(h, { value: 2800, over: false, ring: 0, ringLabel: "0%", sub: "of 2,800" });
  assert.equal(heroTitle(h.value, h.over), "2,800 kcal");
});

test("no targets yet (target 0): shows logged kcal, no sub, no NaN", () => {
  assert.deepEqual(heroView(450, 0), { value: 450, over: false, ring: 0, ringLabel: "0%", sub: null });
  assert.deepEqual(heroView(0, Number.NaN), { value: 0, over: false, ring: 0, ringLabel: "0%", sub: null });
});

test("over target: value is kcal over, ring full, label keeps the real %", () => {
  const h = heroView(3080, 2800);
  assert.equal(h.over, true);
  assert.equal(h.value, 280);
  assert.equal(h.ring, 100);
  assert.equal(h.ringLabel, "110%");
  assert.equal(heroTitle(h.value, h.over), "+280 kcal");
});

test("logging a meal from Log meal and returning to Fuel lowers kcal left", () => {
  const before = heroView(1620, 2800);
  const after = heroView(1620 + 520, 2800);
  assert.equal(before.value, 1180);
  assert.equal(before.ringLabel, "58%");
  assert.equal(after.value, 660);
  assert.ok(after.ring > before.ring);
});

test("water: 2.75 L = 11 pips, filled pips capped at total", () => {
  assert.deepEqual(waterView(1250, 2750), { total: 11, done: 5, label: "1.25 / 2.75 L" });
  assert.equal(waterView(9000, 2750).done, 11);
  assert.deepEqual(waterView(0, 0), { total: 1, done: 0, label: "0 / 0 L" });
  assert.equal(waterView(0, 99_000).total, 16);
});

test("plan chip: null without a plan, logged + skipped count as done", () => {
  assert.equal(planCount(null), null);
  assert.equal(planCount(undefined), null);
  assert.deepEqual(planCount([]), { done: 0, total: 0 });
  assert.deepEqual(
    planCount([{ status: "logged" }, { status: "skipped" }, { status: "planned" }, { status: "logged" }]),
    { done: 3, total: 4 },
  );
});

test("rail badge per status", () => {
  assert.equal(railBadge("planned"), "log");
  assert.equal(railBadge("logged"), "check");
  assert.equal(railBadge("skipped"), "none");
});

test("hero motion runs once per calendar day", () => {
  const now = new Date(2026, 11, 9, 8, 0);
  assert.equal(shouldAnimateToday("", now), true);
  assert.equal(shouldAnimateToday(now.toDateString(), now), false);
  assert.equal(shouldAnimateToday(new Date(2026, 11, 8).toDateString(), now), true);
});
