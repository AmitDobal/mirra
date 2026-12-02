import assert from "node:assert/strict";
import { test } from "node:test";

import { clampPct, countUpValue, MICRO } from "./micro-model";

test("countUpValue ends exactly on target", () => {
  assert.equal(countUpValue(0, 2800, 1), 2800);
  assert.equal(countUpValue(0, 2800, 1.2), 2800);
  assert.equal(countUpValue(0, 100, 0.5), 50);
  assert.equal(countUpValue(0, 100, -1), 0);
});

test("clampPct bounds and sanitises", () => {
  assert.equal(clampPct(-5), 0);
  assert.equal(clampPct(140), 100);
  assert.equal(clampPct(Number.NaN), 0);
  assert.equal(clampPct(42), 42);
});

test("micro timings stay within spec", () => {
  assert.ok(MICRO.fillMs <= 500 && MICRO.digitRollMs <= 400 && MICRO.countUpMs <= 600);
});

// Regression (AMI-215 sweep): useCountUp calls this on the UI thread. Without the directive the
// worklet call aborts the app (Fuel tab and check-in result crashed on open).
test("countUpValue is a worklet", () => {
  assert.match(countUpValue.toString(), /["']worklet["']/);
});
