/**
 * r5 quiz rules (AMI-227): Volt's reactions, the section milestone, the give-back count-up
 * split and Volt's size on give-backs. Pure, no React Native imports.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import { COMMIT, commitPlan } from "../reveal-motion";
import { quizHeaderFor, startsSection } from "../quiz-v2-model";
import { QUIZ_CHEER_MS, createQuizVolt, useQuizVoltStore } from "./quiz-volt";
import { REFLECT_THINK_MS, giveBackVolt, leadingNumber } from "./reflect/reflect-model";

const fakeTimers = () => {
  let next = 1;
  const live = new Map<number, { fn: () => void; ms: number }>();
  return {
    timers: {
      set: (fn: () => void, ms: number) => {
        live.set(next, { fn, ms });
        return next++;
      },
      clear: (h: unknown) => void live.delete(h as number),
    },
    live,
    fire: () => {
      const all = [...live.values()];
      live.clear();
      all.forEach((t) => t.fn());
    },
  };
};

const reset = () => useQuizVoltStore.setState({ pose: "think", bump: 0 });

test("quiz Volt: a cheer hops once, then goes back to thinking", () => {
  reset();
  const t = fakeTimers();
  const volt = createQuizVolt(t.timers);
  volt.react();
  assert.deepEqual(useQuizVoltStore.getState(), { pose: "cheer", bump: 1 });
  assert.deepEqual([...t.live.values()].map((x) => x.ms), [QUIZ_CHEER_MS]);
  t.fire();
  assert.deepEqual(useQuizVoltStore.getState(), { pose: "think", bump: 1 });
});

test("quiz Volt: fast double pick hops twice and keeps one timer (nothing queues)", () => {
  reset();
  const t = fakeTimers();
  const volt = createQuizVolt(t.timers);
  volt.react("cheer");
  volt.react("cheer");
  assert.equal(useQuizVoltStore.getState().bump, 2);
  assert.equal(t.live.size, 1);
});

test("quiz Volt: settle (next question, Back) cancels the cheer at once", () => {
  reset();
  const t = fakeTimers();
  const volt = createQuizVolt(t.timers);
  volt.react("celebrate");
  volt.settle();
  assert.equal(useQuizVoltStore.getState().pose, "think");
  assert.equal(t.live.size, 0);
  // Settling while already thinking writes nothing (no extra render).
  const before = useQuizVoltStore.getState();
  volt.settle();
  assert.equal(useQuizVoltStore.getState(), before);
});

test("quiz Volt: react('think') never hops and sets no timer", () => {
  reset();
  const t = fakeTimers();
  createQuizVolt(t.timers).react("think");
  assert.deepEqual(useQuizVoltStore.getState(), { pose: "think", bump: 0 });
  assert.equal(t.live.size, 0);
});

test("startsSection: only the first question of TRAINING and PLAN is a milestone", () => {
  const adult = { goal: "lose_fat", sex: "male", experience: "new", age: 30 } as const;
  const steps = ["goal", "sex", "age", "experience", "equipment", "schedule", "diet", "trainer", "mirror"];
  const firsts = steps.filter((s) => {
    const h = quizHeaderFor(s, adult);
    return h ? startsSection(h) : false;
  });
  // Exactly one milestone per later section, and never on the first screen of the quiz.
  const sections = firsts.map((s) => quizHeaderFor(s, adult)?.section);
  assert.ok(!firsts.includes("goal"));
  assert.equal(new Set(sections).size, sections.length);
  assert.ok(sections.every((s) => s !== "you"));
});

test("leadingNumber: whole numbers count up, everything else renders as written", () => {
  assert.deepEqual(leadingNumber("3 days"), { value: 3, rest: " days" });
  assert.deepEqual(leadingNumber("1,460"), { value: 1460, rest: "" });
  assert.deepEqual(leadingNumber("2100 kcal"), { value: 2100, rest: " kcal" });
  for (const s of ["Mar 26", "±5 lb", "Steady", "2.5 kg", "", "1,46"]) assert.equal(leadingNumber(s), null, s);
});

test("giveBackVolt: subject size, smaller on a short phone, small beside a figure", () => {
  assert.equal(giveBackVolt(874, false), 160);
  assert.equal(giveBackVolt(667, false), 120);
  assert.equal(giveBackVolt(667, true), 72);
  assert.equal(giveBackVolt(Number.NaN, false), 160);
  assert.ok(REFLECT_THINK_MS <= 600);
});

test("commit beat: Volt celebrates under 1 s; reduced motion holds 600 ms", () => {
  assert.ok(COMMIT.celebrateMs <= 1000);
  assert.equal(commitPlan(false, COMMIT.celebrateMs).waitMs, COMMIT.celebrateMs);
  assert.equal(commitPlan(true, COMMIT.celebrateMs).waitMs, 600);
});
