import assert from "node:assert/strict";
import { test } from "node:test";

import type { ExperienceId, GoalId, SexId } from "../types";
import { ageBand, ctxFromAnswers, FLOW_VERSION, type FlowAnswers } from "./flow-ctx";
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

const CORE: QuizStepId[] = ["goal", "experience", "sex", "age", "height", "weight"];

const PERSONAS: Persona[] = [
  { name: "lose_fat / female / months / 29", a: who("lose_fat", "female", "some_months", 29), total: 20, has: ["target", "pace", "physique", "focus", "cycle", "mirror"], lacks: ["strength-baseline"] },
  { name: "performance / male / y1_2 / 30", a: who("performance", "male", "one_two_years", 30), total: 18, has: ["strength-baseline", "physique", "focus", "mirror"], lacks: ["target", "pace", "cycle"] },
  { name: "consistent / prefer_not / new / 16", a: who("consistent", "prefer_not", "new", 16), total: 14, has: ["equipment", "session", "avoid", "trainer"], lacks: ["target", "pace", "physique", "focus", "mirror", "strength-baseline", "cycle"] },
  { name: "performance / female / new / 25", a: who("performance", "female", "new", 25), total: 18, has: ["physique", "cycle"], lacks: ["target", "strength-baseline"] },
  { name: "build_muscle / male / 3+ / 45", a: who("build_muscle", "male", "three_plus", 45), total: 19, has: ["target", "pace"], lacks: ["strength-baseline", "cycle"] },
  { name: "recomp / male / months / 30", a: who("recomp", "male", "some_months", 30), total: 18, has: ["target", "physique"], lacks: ["pace"] },
  { name: "recomp / prefer_not / months / 60", a: who("recomp", "prefer_not", "some_months", 60), total: 18, has: ["target", "mirror"], lacks: ["pace", "strength-baseline"] },
  { name: "lose_fat / female / new / 16", a: who("lose_fat", "female", "new", 16), total: 18, has: ["target", "cycle"], lacks: ["pace", "mirror"] },
  { name: "consistent / male / 3+ / 35", a: who("consistent", "male", "three_plus", 35), total: 15, has: ["mirror"], lacks: ["target", "physique"] },
  { name: "performance / prefer_not / 3+ / 17", a: who("performance", "prefer_not", "three_plus", 17), total: 17, has: ["strength-baseline", "physique"], lacks: ["mirror", "target"] },
  { name: "build_muscle / sex unset / months / 18", a: who("build_muscle", null, "some_months", 18), total: 19, has: ["target", "pace", "mirror"], lacks: ["strength-baseline", "cycle"] },
];

for (const p of PERSONAS) {
  test(`persona ${p.name} → ${p.total} questions`, () => {
    const steps = visibleSteps(p.a);
    assert.equal(steps.length, p.total);
    assert.equal(resolveQuiz(p.a).total, p.total);
    for (const id of p.has) assert.ok(steps.includes(id), `expected ${id}`);
    for (const id of p.lacks) assert.ok(!steps.includes(id), `unexpected ${id}`);
    // Always-on core (experience right after goal, then the split body stats), table order kept.
    assert.deepEqual(steps.slice(0, 6), CORE);
    assert.equal(steps.at(-1), steps.includes("mirror") ? "mirror" : "trainer");
    const pos = steps.map((s) => QUIZ_STEP_IDS.indexOf(s));
    assert.deepEqual(pos, [...pos].sort((x, y) => x - y));
  });
}

test("table rows are unique and cover every quiz step id; flow version is onb-v3", () => {
  assert.deepEqual(FLOW_TABLE.map((r) => r.id), [...QUIZ_STEP_IDS]);
  assert.equal(FLOW_VERSION, "onb-v3");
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

test("new v3 `when` rules: pace adults on lose/build, focus ≠ consistent, cycle female only", () => {
  const has = (a: FlowAnswers, id: QuizStepId) => visibleSteps(a).includes(id);
  assert.ok(has(who("lose_fat", "male", "new", 18), "pace"));
  assert.ok(!has(who("lose_fat", "male", "new", 17), "pace"));
  assert.ok(!has(who("recomp", "male", "new", 30), "pace"));
  assert.ok(!has(who("performance", "male", "new", 30), "pace"));
  assert.ok(has(who("recomp", "male", "new", 30), "focus"));
  assert.ok(!has(who("consistent", "male", "new", 30), "focus"));
  assert.ok(has(who("consistent", "female", "new", 30), "cycle"));
  assert.ok(!has(who("consistent", "prefer_not", "new", 30), "cycle"));
  assert.ok(!has(who("consistent", null, "new", 30), "cycle"));
  for (const id of ["sex", "age", "height", "weight", "session", "avoid"] as const) {
    assert.ok(has(who("consistent", null, "new", 13), id), `${id} always on`);
  }
});

test("age bands: 17 minor, 18 adult, 40 midlife, 55 senior", () => {
  assert.deepEqual([13, 17, 18, 39, 40, 54, 55, 80].map(ageBand), [
    "minor", "minor", "adult", "adult", "midlife", "midlife", "senior", "senior",
  ]);
});

test("next/prev walk the visible questions; last step → generating route", () => {
  const a = who("performance", "male", "one_two_years", 30);
  const q = resolveQuiz(a);
  assert.equal(nextStep("weight", a), "physique");
  assert.equal(nextStep("focus", a), "strength-baseline");
  assert.equal(prevStep("strength-baseline", a), "focus");
  assert.equal(prevStep("goal", a), null);
  assert.equal(nextStep("mirror", a), null);
  assert.equal(q.nextRoute("mirror"), "/(onboarding)/generating");
  assert.equal(q.nextRoute("trainer"), "/(onboarding)/mirror");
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
  assert.equal(nextStep("weight", a), "equipment");
});

test("index/total/progress: 1-based, hidden id takes the slot it would occupy", () => {
  const a = who("lose_fat", "female", "some_months", 29);
  const q = resolveQuiz(a);
  assert.deepEqual([q.indexOf("goal"), q.indexOf("sex"), q.indexOf("target"), q.indexOf("mirror")], [1, 3, 7, 20]);
  assert.equal(progress("mirror", a), 1);
  assert.equal(progress("goal", a), 1 / 20);
  // Strength baseline is hidden here; it takes the slot equipment has (11).
  assert.equal(q.indexOf("strength-baseline"), 11);
  assert.equal(q.next("strength-baseline"), "equipment");
});

test("changing the goal mid-flow re-totals and re-routes", () => {
  const before = who("lose_fat", "female", "some_months", 29);
  const after = { ...before, goal: "consistent" as const };
  assert.equal(resolveQuiz(before).total, 20);
  assert.equal(resolveQuiz(after).total, 16);
  assert.equal(nextStep("weight", before), "target");
  assert.equal(nextStep("weight", after), "equipment");
  assert.equal(prevStep("equipment", after), "weight");
  const strong = { ...before, goal: "performance" as const };
  assert.equal(nextStep("focus", strong), "strength-baseline");
});

test("variants: target direction, physique / focus by sex, mirror by goal", () => {
  const c = (g: GoalId, s: SexId | null) => ctxFromAnswers(who(g, s, "some_months", 30));
  assert.equal(variantFor("target", c("lose_fat", "male")), "down");
  assert.equal(variantFor("target", c("build_muscle", "male")), "up");
  assert.equal(variantFor("target", c("recomp", "male")), "hold");
  assert.equal(variantFor("physique", c("recomp", "female")), "female");
  assert.equal(variantFor("physique", c("recomp", "male")), "male");
  assert.equal(variantFor("physique", c("recomp", "prefer_not")), "neutral");
  assert.equal(variantFor("focus", c("recomp", null)), "neutral");
  assert.equal(variantFor("lifestyle", c("recomp", "female")), null);
  assert.equal(variantFor("mirror", c("lose_fat", "male")), "lose_fat");
  assert.equal(variantFor("equipment", c("lose_fat", "male")), null);
  assert.equal(copyKeyFor("target", c("lose_fat", "male")), "target.down");
  assert.equal(copyKeyFor("goal", c("lose_fat", "male")), "goal");
});
