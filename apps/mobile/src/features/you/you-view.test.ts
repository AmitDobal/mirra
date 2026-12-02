import assert from "node:assert/strict";
import { test } from "node:test";

import {
  aboutText,
  bodyChips,
  creditsView,
  detailTiles,
  foodChip,
  pacePips,
  planLine,
  splitUnit,
  subscriptionChip,
  trainingChip,
} from "./you-view";

const PROFILE = { sex: "male", ageYears: 29, heightCm: 180.3, weightKg: 79.6, goalWeightKg: 75, pace: "steady" };

test("body chips follow units and skip unset fields (fresh account)", () => {
  assert.deepEqual(bodyChips(PROFILE, "metric"), ["Male", "29", "180 cm", "79.6 kg"]);
  assert.deepEqual(bodyChips(PROFILE, "imperial"), ["Male", "29", `5'11"`, "175 lb"]);
  assert.deepEqual(bodyChips({ sex: null, ageYears: 0, heightCm: null, weightKg: 70 }, "metric"), ["70 kg"]);
  assert.deepEqual(bodyChips(null, "metric"), []);
});

test("splitUnit keeps the unit small and leaves words alone", () => {
  assert.deepEqual(splitUnit("79.6 kg"), { value: "79.6", unit: "kg" });
  assert.deepEqual(splitUnit("175 lb"), { value: "175", unit: "lb" });
  assert.deepEqual(splitUnit(`5'11"`), { value: `5'11"`, unit: null });
  assert.deepEqual(splitUnit("Not set"), { value: "Not set", unit: null });
});

test("s71 tiles: order, lime goal, pace pips, no goal set", () => {
  const tiles = detailTiles(PROFILE, "metric");
  assert.deepEqual(tiles.map((t) => t.label), ["Sex", "Age", "Height", "Weight", "Goal", "Pace"]);
  const goal = tiles.find((t) => t.id === "goalWeightKg");
  assert.deepEqual([goal?.value, goal?.unit, goal?.accent], ["75", "kg", true]);
  assert.equal(tiles.find((t) => t.id === "pace")?.pips, 2);

  const empty = detailTiles({ ...PROFILE, goalWeightKg: null, pace: null }, "metric");
  const noGoal = empty.find((t) => t.id === "goalWeightKg");
  assert.deepEqual([noGoal?.value, noGoal?.empty, noGoal?.accent], ["Not set", true, false]);
  assert.equal(empty.find((t) => t.id === "pace")?.pips, 0);
  assert.equal(detailTiles(null, "imperial").every((t) => t.empty), true);
});

test("pace pips", () => {
  assert.equal(pacePips("aggressive"), 3);
  assert.equal(pacePips("steady"), 2);
  assert.equal(pacePips(undefined), 0);
});

test("about text falls back to a short prompt", () => {
  assert.deepEqual(aboutText({ lifestyleNotes: "  Desk 9–6 " }), { text: "Desk 9–6", empty: false });
  assert.deepEqual(aboutText({ lifestyleNotes: "   " }), { text: "Add a note", empty: true });
  assert.deepEqual(aboutText(null), { text: "Add a note", empty: true });
});

test("plan line: today's workout, else the next, else the first; no plan", () => {
  const plan = {
    summary: { kcalTarget: 2800 },
    days: [
      { date: "2026-12-01", workout: { title: "Pull Day" } },
      { date: "2026-12-02", workout: null },
      { date: "2026-12-03", workout: { title: "Push Day" } },
      { date: "2026-12-05", workout: { title: "Legs" } },
    ],
  };
  assert.equal(planLine(plan, "2026-12-03"), "Push Day · 2,800 kcal");
  assert.equal(planLine(plan, "2026-12-04"), "Legs · 2,800 kcal");
  assert.equal(planLine(plan, "2026-12-09"), "Pull Day · 2,800 kcal");
  assert.equal(planLine({ summary: { kcalTarget: 2000 }, days: [] }, "2026-12-03"), "2,000 kcal");
  assert.equal(planLine(null, "2026-12-03"), "No plan yet");
});

test("training + food chips", () => {
  assert.equal(trainingChip({ trainDays: [1, 3, 3, 5, 9] }), "3 days");
  assert.equal(trainingChip({ trainDays: [2] }), "1 day");
  assert.equal(trainingChip(null), null);
  assert.equal(foodChip({ dietTags: ["high_protein"] }), "High protein");
  assert.equal(foodChip({ dietTags: [] }), null);
});

test("subscription chip: free, pro, trial, expired, unknown (offline before /me)", () => {
  assert.equal(subscriptionChip("none"), "Free");
  assert.equal(subscriptionChip("active"), "Pro");
  assert.equal(subscriptionChip("grace"), "Pro");
  assert.equal(subscriptionChip("trial"), "Trial");
  assert.equal(subscriptionChip("expired"), "Expired");
  assert.equal(subscriptionChip(null), null);
});

test("credits ring: loaded, exhausted, not loaded (offline), bad date", () => {
  const v = creditsView({ remaining: 150, resetsAt: "2027-01-01T12:00:00Z" }, 200);
  assert.deepEqual([v.pct, v.value, v.sub, v.exhausted], [75, "150", "Resets Jan 1", false]);
  const out = creditsView({ remaining: -3, resetsAt: "2027-01-01T12:00:00Z" }, 200);
  assert.deepEqual([out.pct, out.value, out.exhausted], [0, "0", true]);
  const none = creditsView(null, 0);
  assert.deepEqual([none.value, none.sub], ["—", "Tap to refresh"]);
  assert.equal(creditsView({ remaining: 5, resetsAt: "nope" }, 0).sub, "Tap to refresh");
  assert.equal(creditsView({ remaining: 500, resetsAt: "nope" }, 200).pct, 100);
});
