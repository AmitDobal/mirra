import assert from "node:assert/strict";
import { test } from "node:test";

import { QUIZ_STEP_IDS, REFLECT_IDS, type QuizStepId } from "@/features/onboarding/flow/flow-table";

import {
  auditReflect,
  auditScreens,
  countWords,
  MAX_OPTION_WORDS,
  MAX_SCREEN_WORDS,
  reflectWords,
  screenWords,
} from "./index";

/** Copy keys each quiz step renders (variants included). */
const STEP_KEYS: Record<QuizStepId, readonly string[]> = {
  goal: ["you.goal"],
  experience: ["you.experience"],
  sex: ["you.sex"],
  age: ["you.age"],
  height: ["you.height"],
  weight: ["you.weight"],
  target: ["you.targetDown", "you.targetUp", "you.targetHold"],
  pace: ["you.pace"],
  physique: ["you.physique"],
  focus: ["you.focus"],
  "strength-baseline": ["training.baseline"],
  equipment: ["training.equipment"],
  schedule: ["training.days"],
  session: ["training.session"],
  lifestyle: ["training.lifestyle"],
  cycle: ["training.cycle"],
  diet: ["plan.diet"],
  avoid: ["plan.avoid"],
  cuisine: ["plan.cuisine"],
  trainer: ["plan.trainer"],
  mirror: ["plan.mirror"],
};

test("word counter: units, numbers and symbols are free", () => {
  assert.equal(countWords("What's the goal?"), 3);
  assert.equal(countWords("Projected for −13 lb, steady pace."), 4);
  assert.equal(countWords("180 min a week"), 2);
  assert.equal(countWords("Legs · Core · Arms"), 3);
  assert.equal(countWords("Lean & cut"), 2);
  assert.equal(countWords(""), 0);
});

test(`every screen has ≤ ${MAX_SCREEN_WORDS} counted words`, () => {
  const over = Object.entries(auditScreens())
    .map(([key, s]) => ({ key, words: screenWords(s) }))
    .filter((s) => s.words > MAX_SCREEN_WORDS);
  assert.deepEqual(over, [], `over budget: ${JSON.stringify(over)}`);
});

test(`every option label has ≤ ${MAX_OPTION_WORDS} words`, () => {
  const long: string[] = [];
  for (const [key, s] of Object.entries(auditScreens())) {
    for (const [id, label] of Object.entries(s.options ?? {})) {
      if (countWords(label) > MAX_OPTION_WORDS) long.push(`${key}.${id}: ${label}`);
    }
  }
  assert.deepEqual(long, []);
});

test("every give-back line fits the budget", () => {
  const over = Object.entries(auditReflect()).filter(([, r]) => reflectWords(r) > MAX_SCREEN_WORDS);
  assert.deepEqual(over, []);
  for (const id of REFLECT_IDS) assert.ok(id in auditReflect(), `missing give-back copy ${id}`);
});

test("every quiz step has copy, and every quiz screen has a Volt bubble", () => {
  const screens = auditScreens();
  for (const id of QUIZ_STEP_IDS) {
    for (const key of STEP_KEYS[id]) {
      assert.ok(screens[key], `missing copy ${key} for step ${id}`);
      assert.ok(countWords(screens[key]!.bubble) > 0, `empty bubble ${key}`);
    }
  }
});

test("PM lock: cycle's 'Nothing's tracked' lives behind the info button, not the bubble", () => {
  const cycle = auditScreens()["training.cycle"]!;
  assert.ok(!/tracked/i.test(cycle.bubble));
  assert.match(cycle.info ?? "", /Nothing's tracked/);
});
