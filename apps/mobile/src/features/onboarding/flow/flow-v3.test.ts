import assert from "node:assert/strict";
import { test } from "node:test";

import { headerSegments } from "../components/flow-header-model";
import type { ExperienceId, GoalId, SexId } from "../types";
import type { FlowAnswers } from "./flow-ctx";
import { advanceFrom } from "./flow-nav";
import { FLOW_ROWS, FLOW_TABLE, type FlowRow } from "./flow-table";
import { isAutoStep, resolveQuiz, sectionsOf, visibleRows } from "./resolve-flow";

const who = (goal: GoalId, sex: SexId | null, experience: ExperienceId, age: number): FlowAnswers => ({
  goal,
  sex,
  experience,
  age,
});

/** Flow as one string: questions by id, give-backs as `R:<id>`. */
const order = (a: FlowAnswers) => visibleRows(a).map((r) => (r.kind === "reflect" ? `R:${r.id}` : r.id));

test("lose fat / female / months / 29: 20 questions, R0–R5 where §1.1 says", () => {
  assert.deepEqual(order(who("lose_fat", "female", "some_months", 29)), [
    "goal", "experience", "R:rhythm",
    "sex", "age", "height", "weight", "R:burn",
    "target", "pace", "R:target",
    "physique", "focus", "R:look",
    "equipment", "schedule", "session", "R:week",
    "lifestyle", "cycle",
    "diet", "avoid", "R:fuel",
    "cuisine", "trainer", "mirror",
  ]);
  assert.equal(resolveQuiz(who("lose_fat", "female", "some_months", 29)).total, 20);
});

test("get stronger / male / 1–2 yrs: 18 questions, baseline opens TRAINING, no R2", () => {
  const a = who("performance", "male", "one_two_years", 30);
  assert.deepEqual(order(a), [
    "goal", "experience", "R:rhythm",
    "sex", "age", "height", "weight", "R:burn",
    "physique", "focus", "R:look",
    "strength-baseline", "equipment", "schedule", "session", "R:week",
    "lifestyle",
    "diet", "avoid", "R:fuel",
    "cuisine", "trainer", "mirror",
  ]);
  assert.equal(resolveQuiz(a).total, 18);
});

test("get consistent / prefer not / new / 16: 14 questions, no R2/R3, no mirror", () => {
  const a = who("consistent", "prefer_not", "new", 16);
  assert.deepEqual(order(a), [
    "goal", "experience", "R:rhythm",
    "sex", "age", "height", "weight", "R:burn",
    "equipment", "schedule", "session", "R:week",
    "lifestyle",
    "diet", "avoid", "R:fuel",
    "cuisine", "trainer",
  ]);
  assert.equal(resolveQuiz(a).total, 14);
});

test("recomp holds: R2 follows target directly (no pace)", () => {
  const rows = order(who("recomp", "male", "some_months", 30));
  assert.equal(rows[rows.indexOf("target") + 1], "R:target");
});

const GOALS: GoalId[] = ["lose_fat", "build_muscle", "recomp", "performance", "consistent"];
const SEXES: (SexId | null)[] = ["female", "male", "prefer_not"];
const EXPERIENCE: ExperienceId[] = ["new", "some_months", "one_two_years", "three_plus"];
const AGES = [16, 29];

const everyone = (): FlowAnswers[] =>
  GOALS.flatMap((g) => SEXES.flatMap((s) => EXPERIENCE.flatMap((e) => AGES.map((age) => who(g, s, e, age)))));

const longestRun = (rows: readonly FlowRow[]): number => {
  let run = 0;
  let max = 0;
  for (const r of rows) {
    run = r.kind === "question" ? run + 1 : 0;
    max = Math.max(max, run);
  }
  return max;
};

test("≤ 4 questions between give-backs: 5 goals × 3 sexes × 4 experience × minor/adult", () => {
  for (const a of everyone()) {
    const rows = visibleRows(a);
    assert.ok(longestRun(rows) <= 4, `${JSON.stringify(a)} → run ${longestRun(rows)}: ${order(a).join(" ")}`);
    // Never two give-backs in a row, never a give-back first.
    assert.equal(rows[0]?.kind, "question");
    rows.forEach((r, i) => {
      if (r.kind === "reflect") assert.equal(rows[i - 1]?.kind, "question");
    });
  }
});

test("give-backs never count toward the total or the index", () => {
  for (const a of everyone()) {
    const q = resolveQuiz(a);
    const questions = visibleRows(a).filter((r) => r.kind === "question");
    assert.equal(q.total, questions.length);
    questions.forEach((r, i) => assert.equal(q.indexOf(r.id as never), i + 1));
  }
});

test("minors never see pace (any goal, sex, experience)", () => {
  for (const a of everyone().filter((x) => x.age < 18)) {
    assert.ok(!resolveQuiz(a).steps.includes("pace"));
  }
});

test("question → push its give-back; give-back → replace with the next question", () => {
  const a = who("lose_fat", "female", "some_months", 29);
  assert.deepEqual(advanceFrom({ kind: "question", id: "experience" }, a), { method: "push", href: "/(onboarding)/reflect/rhythm" });
  assert.deepEqual(advanceFrom({ kind: "reflect", id: "rhythm" }, a), { method: "replace", href: "/(onboarding)/sex" });
  assert.deepEqual(advanceFrom({ kind: "question", id: "sex" }, a), { method: "push", href: "/(onboarding)/age" });
  assert.deepEqual(advanceFrom({ kind: "question", id: "pace" }, a), { method: "push", href: "/(onboarding)/reflect/target" });
  assert.deepEqual(advanceFrom({ kind: "reflect", id: "fuel" }, a), { method: "replace", href: "/(onboarding)/cuisine" });
  assert.deepEqual(advanceFrom({ kind: "question", id: "mirror" }, a), { method: "push", href: "/(onboarding)/generating" });
  // Minor lose fat: pace hidden, so target pushes R2.
  assert.equal(advanceFrom({ kind: "question", id: "target" }, who("lose_fat", "female", "new", 16)).href, "/(onboarding)/reflect/target");
});

test("Back skips give-backs: a simulated stack walk never lands on reflect/*", () => {
  for (const a of [who("lose_fat", "female", "some_months", 29), who("consistent", "prefer_not", "new", 16)]) {
    const stack: string[] = ["/(onboarding)/goal"];
    let from: Parameters<typeof advanceFrom>[0] = { kind: "question", id: "goal" };
    for (;;) {
      const move = advanceFrom(from, a);
      if (move.method === "push") stack.push(move.href);
      else stack[stack.length - 1] = move.href;
      if (move.href.endsWith("/generating")) break;
      const seg = move.href.split("/");
      from = seg.at(-2) === "reflect"
        ? { kind: "reflect", id: seg.at(-1) as never }
        : { kind: "question", id: seg.at(-1) as never };
    }
    stack.pop();
    assert.ok(stack.every((href) => !href.includes("/reflect/")), stack.join(" "));
    assert.equal(stack.length, resolveQuiz(a).total);
  }
});

test("sections: sizes sum to total, fill counts the current question, per §1.1", () => {
  const a = who("lose_fat", "female", "some_months", 29);
  assert.deepEqual(sectionsOf(a, "goal"), [
    { id: "you", size: 10, done: 1 },
    { id: "training", size: 5, done: 0 },
    { id: "plan", size: 5, done: 0 },
  ]);
  assert.deepEqual(sectionsOf(a, "cycle").map((s) => s.done), [10, 5, 0]);
  assert.deepEqual(sectionsOf(who("performance", "male", "one_two_years", 30), "goal").map((s) => s.size), [8, 5, 5]);
  assert.deepEqual(sectionsOf(who("consistent", "prefer_not", "new", 16), "goal").map((s) => s.size), [6, 4, 4]);
  const segs = headerSegments(sectionsOf(a, "equipment"));
  assert.deepEqual(segs.map((s) => s.active), [false, true, false]);
  assert.deepEqual(segs.map((s) => s.weight), [0.5, 0.25, 0.25]);
  assert.deepEqual(segs.map((s) => s.fill), [1, 0.2, 0]);
});

test("auto-advance flags: single-pick steps only", () => {
  const auto = FLOW_TABLE.filter((s) => isAutoStep(s.id)).map((s) => s.id);
  assert.deepEqual(auto, ["goal", "experience", "sex", "pace", "physique", "session", "cycle"]);
  for (const id of ["age", "height", "weight", "equipment", "diet", "avoid", "focus", "schedule"] as const) {
    assert.equal(isAutoStep(id), false, `${id} keeps a sticky Next`);
  }
});

test("owns moved with the field: pace, focusAreas, cycleAware", () => {
  const owner = (key: string) => FLOW_TABLE.find((s) => (s.owns as readonly string[]).includes(key))?.id;
  assert.equal(owner("pace"), "pace");
  assert.equal(owner("focusAreas"), "focus");
  assert.equal(owner("cycleAware"), "cycle");
  assert.equal(owner("goalWeightKg"), "target");
  assert.equal(owner("physiqueTarget"), "physique");
  assert.equal(FLOW_ROWS.filter((r) => r.kind === "reflect").length, 6);
});
