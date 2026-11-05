import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";

import { OnboardingBodySchema } from "@mirra/contracts";

import { goalDisplayName } from "@/content/onboarding-flow";

import { toOnboardingBody } from "../map-body";
import { useOnboardingStore } from "../store";
import type { OnboardingAnswers } from "../types";
import { normalizeForSubmit } from "./normalize";
import { cardGender, focusAreaOrder, imageryModeForSex, physiqueOrder } from "./variants";
import { ctxFromAnswers } from "./flow-ctx";

const st = () => useOnboardingStore.getState();
/** Raw answers that bypass store guards (normalize is defense in depth). */
const raw = (over: Partial<OnboardingAnswers>): OnboardingAnswers => ({ ...st(), ...over });

beforeEach(() => {
  st().reset();
  st().setSex("female");
  st().toggleCuisine("indian");
});

test("hidden target → goalWeightKg and pace null", () => {
  for (const goal of ["performance", "consistent"] as const) {
    const n = normalizeForSubmit(raw({ goal, goalWeightKg: 70, pace: "aggressive" }));
    assert.deepEqual([n.goalWeightKg, n.pace], [null, null]);
  }
});

test("hold (recomp) keeps the weight but sends pace null", () => {
  const n = normalizeForSubmit(raw({ goal: "recomp", goalWeightKg: 76, pace: "steady" }));
  assert.deepEqual([n.goalWeightKg, n.pace], [76, null]);
});

test("minors never send an aggressive pace", () => {
  const n = normalizeForSubmit(raw({ goal: "lose_fat", age: 16, pace: "aggressive" }));
  assert.equal(n.pace, "steady");
  assert.equal(normalizeForSubmit(raw({ goal: "lose_fat", age: 18, pace: "aggressive" })).pace, "aggressive");
});

test("minors never send a mirror media id", () => {
  assert.equal(normalizeForSubmit(raw({ age: 16, mirrorMediaId: "m1" })).mirrorMediaId, null);
  assert.equal(normalizeForSubmit(raw({ age: 30, mirrorMediaId: "m1" })).mirrorMediaId, "m1");
});

test("cycleAware only for female; null otherwise", () => {
  assert.equal(normalizeForSubmit(raw({ sex: "female", cycleAware: true })).cycleAware, true);
  assert.equal(normalizeForSubmit(raw({ sex: "male", cycleAware: true })).cycleAware, null);
  assert.equal(normalizeForSubmit(raw({ sex: "prefer_not", cycleAware: true })).cycleAware, null);
});

test("strength baseline: hidden → null, invalid rows dropped, empty → null", () => {
  const rows = [
    { lift: "bench_press" as const, weightKg: 80, reps: 5 },
    { lift: "deadlift" as const, weightKg: 0, reps: 5 },
    { lift: "back_squat" as const, weightKg: 100, reps: 25 },
  ];
  const strong = { goal: "performance" as const, experience: "one_two_years" as const };
  assert.deepEqual(normalizeForSubmit(raw({ ...strong, strengthBaseline: rows })).strengthBaseline, [rows[0]]);
  assert.equal(normalizeForSubmit(raw({ ...strong, experience: "new", strengthBaseline: rows })).strengthBaseline, null);
  assert.equal(normalizeForSubmit(raw({ goal: "lose_fat", strengthBaseline: rows })).strengthBaseline, null);
  assert.equal(normalizeForSubmit(raw({ ...strong, strengthBaseline: [] })).strengthBaseline, null);
});

test("hidden physique (consistent) → physique + focus null; focus trimmed to 3", () => {
  const n = normalizeForSubmit(raw({ goal: "consistent", physiqueTarget: "toned", focusAreas: ["glutes"] }));
  assert.deepEqual([n.physiqueTarget, n.focusAreas], [null, null]);
  const m = normalizeForSubmit(raw({ goal: "lose_fat", focusAreas: ["glutes", "legs", "core", "arms"] }));
  assert.deepEqual(m.focusAreas, ["glutes", "legs", "core"]);
});

test("toOnboardingBody sends v2 fields + flowVersion and passes the contract", () => {
  st().setGoal("recomp");
  st().setCycleAware(true);
  st().toggleFocusArea("glutes");
  const body = toOnboardingBody(st());
  assert.equal(body.preferences.flowVersion, "onb-v3");
  assert.equal(body.profile.pace, null);
  assert.deepEqual(body.preferences.focusAreas, ["glutes"]);
  assert.equal(body.preferences.cycleAware, true);
  assert.equal(body.preferences.strengthBaseline, null);
  assert.ok(OnboardingBodySchema.safeParse(body).success);
});

test("v1-shaped body (no v2 fields) still parses (backward compatible)", () => {
  const body = toOnboardingBody(st());
  const { focusAreas: _f, cycleAware: _c, strengthBaseline: _s, flowVersion: _v, ...v1 } = body.preferences;
  assert.ok(OnboardingBodySchema.safeParse({ ...body, preferences: v1 }).success);
});

test("physique order by sex, goal-led for prefer_not, strong first for 55+", () => {
  const ctx = (over: Partial<OnboardingAnswers>) => ctxFromAnswers(raw(over));
  assert.deepEqual(physiqueOrder(ctx({ sex: "female", age: 30 })), ["toned", "lean_cut", "athletic", "strong", "muscular"]);
  assert.deepEqual(physiqueOrder(ctx({ sex: "male", age: 30 })), ["lean_cut", "muscular", "athletic", "strong", "toned"]);
  assert.equal(physiqueOrder(ctx({ sex: "prefer_not", goal: "build_muscle", age: 30 }))[0], "muscular");
  assert.equal(physiqueOrder(ctx({ sex: "prefer_not", goal: "performance", age: 30 }))[0], "strong");
  assert.equal(physiqueOrder(ctx({ sex: "prefer_not", goal: "recomp", age: 30 }))[0], "athletic");
  const senior = physiqueOrder(ctx({ sex: "female", age: 60 }));
  assert.equal(senior[0], "strong");
  assert.equal(new Set(senior).size, 5);
});

test("focus order by sex; prefer-not → mixed imagery alternating F/M/F", () => {
  assert.equal(focusAreaOrder("female")[0], "glutes");
  assert.equal(focusAreaOrder("male")[0], "chest");
  assert.equal(focusAreaOrder("prefer_not")[0], "legs");
  assert.equal(imageryModeForSex("prefer_not"), "mixed");
  assert.equal(imageryModeForSex("female"), "female");
  assert.equal(imageryModeForSex("male"), "male");
  assert.deepEqual([0, 1, 2].map((i) => cardGender("mixed", i)), ["female", "male", "female"]);
  assert.deepEqual([0, 1, 2].map((i) => cardGender("male", i)), ["male", "male", "male"]);
});

test("Performance is relabelled Get stronger (id unchanged)", () => {
  // content/onboarding.ts pulls react-native (store-copy), so check its source text.
  const here = dirname(fileURLToPath(import.meta.url));
  const src = readFileSync(join(here, "../../../content/onboarding.ts"), "utf8");
  assert.match(src, /id: "performance" as const, label: "Get stronger"/);
  assert.doesNotMatch(src, /label: "Performance"/);
  assert.equal(goalDisplayName.performance, "Get stronger");
});
