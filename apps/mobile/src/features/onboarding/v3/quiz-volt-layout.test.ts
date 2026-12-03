/** Volt's size on quiz steps (AMI-233): grows into spare room, never pushes an answer under the button. */
import assert from "node:assert/strict";
import { test } from "node:test";

import { QUIZ_STEP_IDS } from "../flow/flow-table";
import {
  QUIZ_BODY_PT,
  VOLT_INLINE,
  VOLT_TOP_SIZES,
  isTopVolt,
  quizBodyRoom,
  quizTopNeed,
  quizVoltSize,
} from "./quiz-volt-layout";

const PHONES = {
  se: { height: 667, insets: { top: 20, bottom: 0 } },
  pro: { height: 874, insets: { top: 62, bottom: 34 } },
  max: { height: 956, insets: { top: 62, bottom: 34 } },
} as const;

const BUTTONS = [
  { hasCta: false, hasSecondary: false },
  { hasCta: true, hasSecondary: false },
  { hasCta: true, hasSecondary: true },
] as const;

test("every listed step is a real quiz step", () => {
  for (const step of Object.keys(QUIZ_BODY_PT)) assert.ok((QUIZ_STEP_IDS as readonly string[]).includes(step), step);
});

test("every step × phone × buttons: a top Volt always fits above the sticky button", () => {
  for (const step of QUIZ_STEP_IDS) {
    for (const [name, phone] of Object.entries(PHONES)) {
      for (const buttons of BUTTONS) {
        const input = { step, ...phone, ...buttons };
        const size = quizVoltSize(input);
        assert.ok(size === VOLT_INLINE || VOLT_TOP_SIZES.includes(size), `${step} ${name}: ${size}`);
        if (isTopVolt(size)) {
          const need = quizTopNeed(step, size);
          assert.ok(need !== null && need <= quizBodyRoom(input), `${step} ${name} overflows with ${size}`);
        }
      }
    }
  }
});

test("full steps keep the inline Volt on every phone", () => {
  const full = ["physique", "focus", "strength-baseline", "lifestyle", "avoid", "cuisine", "trainer", "mirror"];
  for (const step of full) {
    for (const phone of Object.values(PHONES)) {
      assert.equal(quizVoltSize({ step, ...phone, hasCta: true, hasSecondary: false }), VOLT_INLINE, step);
    }
  }
});

test("roomy steps get the trainer on top: big on a tall phone, and on the SE where it fits", () => {
  const auto = { hasCta: false, hasSecondary: false };
  const next = { hasCta: true, hasSecondary: false };
  assert.equal(quizVoltSize({ step: "sex", ...PHONES.pro, ...auto }), 160);
  assert.equal(quizVoltSize({ step: "sex", ...PHONES.se, ...auto }), 160);
  assert.equal(quizVoltSize({ step: "cycle", ...PHONES.se, ...auto }), 160);
  assert.equal(quizVoltSize({ step: "schedule", ...PHONES.se, ...next }), 160);
  assert.equal(quizVoltSize({ step: "equipment", ...PHONES.pro, ...next }), 128);
  assert.equal(quizVoltSize({ step: "equipment", ...PHONES.se, ...next }), VOLT_INLINE);
  assert.ok(isTopVolt(quizVoltSize({ step: "goal", ...PHONES.pro, ...auto })));
  assert.ok(isTopVolt(quizVoltSize({ step: "age", ...PHONES.pro, ...next })));
  // The wheel and the rulers do not scroll: on the SE Volt stays small beside the question.
  for (const step of ["age", "height", "weight", "target", "goal"]) {
    assert.equal(quizVoltSize({ step, ...PHONES.se, ...next, hasSecondary: step === "target" }), VOLT_INLINE, step);
  }
});

test("a smaller phone never gets a bigger Volt, and more buttons never grow him", () => {
  for (const step of QUIZ_STEP_IDS) {
    for (const buttons of BUTTONS) {
      const se = quizVoltSize({ step, ...PHONES.se, ...buttons });
      const pro = quizVoltSize({ step, ...PHONES.pro, ...buttons });
      const max = quizVoltSize({ step, ...PHONES.max, ...buttons });
      assert.ok(se <= pro && pro <= max, step);
    }
    const none = quizVoltSize({ step, ...PHONES.pro, ...BUTTONS[0] });
    const both = quizVoltSize({ step, ...PHONES.pro, ...BUTTONS[2] });
    assert.ok(both <= none, step);
  }
});

test("unknown step or broken numbers fall back to the inline Volt", () => {
  const ok = { ...PHONES.pro, hasCta: true, hasSecondary: false };
  assert.equal(quizVoltSize({ step: "nope", ...ok }), VOLT_INLINE);
  assert.equal(quizVoltSize({ step: "sex", ...ok, height: 0 }), VOLT_INLINE);
  assert.equal(quizVoltSize({ step: "sex", ...ok, height: Number.NaN }), VOLT_INLINE);
  assert.equal(quizVoltSize({ step: "sex", ...ok, height: 320 }), VOLT_INLINE);
  assert.equal(quizVoltSize({ step: "sex", ...ok, insets: { top: Number.NaN, bottom: -4 } }), 160);
});
