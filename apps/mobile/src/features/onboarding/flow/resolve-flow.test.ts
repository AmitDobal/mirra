import assert from "node:assert/strict";
import { test } from "node:test";

import type { ExperienceId, GoalId, SexId } from "../types";
import { ageBand, ctxFromAnswers, type FlowAnswers } from "./flow-ctx";
import { FLOW_TABLE, QUIZ_STEP_IDS, type QuizStepId } from "./flow-table";
import {
  copyKeyFor,
  matches,
  nextStep,
  prevStep,
  progress,
  resolveQuiz,
  variantFor,
  visibleSteps,
} from "./resolve-flow";

const who = (goal: GoalId, sex: SexId | null, experience: ExperienceId, age: number): FlowAnswers => ({
  goal,
  sex,
  experience,
  age,
});

type Persona = {
  name: string;
  a: FlowAnswers;
  total: number;
  has: QuizStepId[];
  lacks: QuizStepId[];
};

const PERSONAS: Persona[] = [
  { name: "lose_fat / female / months / 29", a: who("lose_fat", "female", "some_months", 29), total: 12, has: ["target", "physique", "mirror"], lacks: ["strength-baseline"] },
  { name: "performance / male / y1_2 / 30", a: who("performance", "male", "one_two_years", 30), total: 12, has: ["strength-baseline", "physique", "mirror"], lacks: ["target"] },
  { name: "consistent / prefer_not / new / 16", a: who("consistent", "prefer_not", "new", 16), total: 9, has: ["equipment", "trainer"], lacks: ["target", "physique", "mirror", "strength-baseline"] },
  { name: "performance / female / new / 25", a: who("performance", "female", "new", 25), total: 11, has: ["physique"], lacks: ["target", "strength-baseline"] },
  { name: "build_muscle / male / 3+ / 45", a: who("build_muscle", "male", "three_plus", 45), total: 12, has: ["target"], lacks: ["strength-baseline"] },
  { name: "recomp / prefer_not / months / 60", a: who("recomp", "prefer_not", "some_months", 60), total: 12, has: ["target", "mirror"], lacks: ["strength-baseline"] },
  { name: "lose_fat / female / new / 16", a: who("lose_fat", "female", "new", 16), total: 11, has: ["target"], lacks: ["mirror"] },
  { name: "consistent / male / 3+ / 35", a: who("consistent", "male", "three_plus", 35), total: 10, has: ["mirror"], lacks: ["target", "physique"] },
  { name: "performance / prefer_not / 3+ / 17", a: who("performance", "prefer_not", "three_plus", 17), total: 11, has: ["strength-baseline", "physique"], lacks: ["mirror", "target"] },
  { name: "build_muscle / sex unset / months / 18", a: who("build_muscle", null, "some_months", 18), total: 12, has: ["target", "mirror"], lacks: ["strength-baseline"] },
];

for (const p of PERSONAS) {
  test(`persona ${p.name} → ${p.total} steps`, () => {
    const steps = visibleSteps(p.a);
    assert.equal(steps.length, p.total);
    assert.equal(resolveQuiz(p.a).total, p.total);
    for (const id of p.has) assert.ok(steps.includes(id), `expected ${id}`);
    for (const id of p.lacks) assert.ok(!steps.includes(id), `unexpected ${id}`);
    // Always-on core and table order preserved.
    assert.deepEqual(steps.slice(0, 3), ["goal", "experience", "body-stats"]);
    assert.equal(steps.at(-1), steps.includes("mirror") ? "mirror" : "trainer");
    const pos = steps.map((s) => QUIZ_STEP_IDS.indexOf(s));
    assert.deepEqual(pos, [...pos].sort((x, y) => x - y));
  });
}

test("table rows are unique and cover every quiz step id", () => {
  assert.deepEqual(FLOW_TABLE.map((r) => r.id), [...QUIZ_STEP_IDS]);
});

test("every `when` key filters on its own", () => {
  const ctx = ctxFromAnswers(who("lose_fat", "female", "new", 30));
  assert.equal(matches(undefined, ctx), true);
  assert.equal(matches({ goals: ["lose_fat"] }, ctx), true);
  assert.equal(matches({ goals: ["recomp"] }, ctx), false);
  assert.equal(matches({ notGoals: ["lose_fat"] }, ctx), false);
  assert.equal(matches({ notGoals: ["consistent"] }, ctx), true);
  assert.equal(matches({ sexes: ["female"] }, ctx), true);
  assert.equal(matches({ sexes: ["male"] }, ctx), false);
  assert.equal(matches({ sexes: ["female"] }, { ...ctx, sex: null }), false);
  assert.equal(matches({ minAge: 18 }, ctx), true);
  assert.equal(matches({ minAge: 18 }, { ...ctx, age: 17 }), false);
  assert.equal(matches({ notExperience: ["new"] }, ctx), false);
  assert.equal(matches({ notExperience: ["new"] }, { ...ctx, experience: "some_months" }), true);
});

test("age bands: 17 minor, 18 adult, 40 midlife, 55 senior", () => {
  assert.deepEqual([13, 17, 18, 39, 40, 54, 55, 80].map(ageBand), [
    "minor", "minor", "adult", "adult", "midlife", "midlife", "senior", "senior",
  ]);
});

test("next/prev walk the visible list; last step → generating route", () => {
  const a = who("performance", "male", "one_two_years", 30);
  const q = resolveQuiz(a);
  assert.equal(nextStep("body-stats", a), "strength-baseline");
  assert.equal(nextStep("strength-baseline", a), "physique");
  assert.equal(prevStep("physique", a), "strength-baseline");
  assert.equal(prevStep("goal", a), null);
  assert.equal(nextStep("mirror", a), null);
  assert.equal(q.nextRoute("mirror"), "/(onboarding)/generating");
  assert.equal(q.nextRoute("trainer"), "/(onboarding)/mirror");
  // Walking next from goal visits every step exactly once; walking prev returns.
  const fwd: QuizStepId[] = ["goal"];
  for (let n = nextStep("goal", a); n; n = nextStep(n, a)) fwd.push(n);
  assert.deepEqual(fwd, q.steps);
  const back: QuizStepId[] = ["mirror"];
  for (let p = prevStep("mirror", a); p; p = prevStep(p, a)) back.unshift(p);
  assert.deepEqual(back, q.steps);
});

test("minor last step is trainer → generating", () => {
  const a = who("consistent", "prefer_not", "new", 16);
  assert.equal(resolveQuiz(a).nextRoute("trainer"), "/(onboarding)/generating");
  assert.equal(nextStep("body-stats", a), "equipment");
});

test("index/total/progress: 1-based, hidden id takes the slot it would occupy", () => {
  const a = who("lose_fat", "female", "some_months", 29);
  const q = resolveQuiz(a);
  assert.deepEqual([q.indexOf("goal"), q.indexOf("target"), q.indexOf("mirror")], [1, 4, 12]);
  assert.equal(progress("mirror", a), 1);
  assert.equal(progress("goal", a), 1 / 12);
  // Strength baseline is hidden here; it takes the slot physique has (5).
  assert.equal(q.indexOf("strength-baseline"), 5);
  assert.equal(q.next("strength-baseline"), "physique");
});

test("changing the goal mid-flow re-totals and re-routes", () => {
  const before = who("lose_fat", "female", "some_months", 29);
  const after = { ...before, goal: "consistent" as const };
  assert.equal(resolveQuiz(before).total, 12);
  assert.equal(resolveQuiz(after).total, 10);
  assert.equal(nextStep("body-stats", before), "target");
  assert.equal(nextStep("body-stats", after), "equipment");
  assert.equal(resolveQuiz(after).indexOf("schedule"), 5);
  // Back from equipment after the switch skips the now-hidden steps.
  assert.equal(prevStep("equipment", after), "body-stats");
  const strong = { ...before, goal: "performance" as const };
  assert.equal(nextStep("body-stats", strong), "strength-baseline");
});

test("variants: target direction, physique by sex, lifestyle cycle, mirror by goal", () => {
  const c = (g: GoalId, s: SexId | null) => ctxFromAnswers(who(g, s, "some_months", 30));
  assert.equal(variantFor("target", c("lose_fat", "male")), "down");
  assert.equal(variantFor("target", c("build_muscle", "male")), "up");
  assert.equal(variantFor("target", c("recomp", "male")), "hold");
  assert.equal(variantFor("physique", c("recomp", "female")), "female");
  assert.equal(variantFor("physique", c("recomp", "male")), "male");
  assert.equal(variantFor("physique", c("recomp", "prefer_not")), "neutral");
  assert.equal(variantFor("physique", c("recomp", null)), "neutral");
  assert.equal(variantFor("lifestyle", c("recomp", "female")), "female");
  assert.equal(variantFor("lifestyle", c("recomp", "prefer_not")), "default");
  assert.equal(variantFor("mirror", c("lose_fat", "male")), "lose_fat");
  assert.equal(variantFor("equipment", c("lose_fat", "male")), null);
  assert.equal(copyKeyFor("target", c("lose_fat", "male")), "target.down");
  assert.equal(copyKeyFor("goal", c("lose_fat", "male")), "goal");
});
