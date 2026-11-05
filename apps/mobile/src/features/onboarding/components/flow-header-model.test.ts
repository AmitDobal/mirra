import assert from "node:assert/strict";
import { test } from "node:test";

import { fillPercent, flowProgress, flowStepLabel } from "./flow-header-model";

test("progress is index / total, Stitch S05 3/8 = 37.5 %", () => {
  assert.equal(flowProgress(3, 8), 0.375);
  assert.equal(fillPercent(flowProgress(3, 8)), "37.5%");
  assert.equal(fillPercent(flowProgress(4, 12)), "33.33%");
});

test("progress clamps to 0..1", () => {
  assert.equal(flowProgress(0, 8), 0);
  assert.equal(flowProgress(9, 8), 1);
  assert.equal(flowProgress(-2, 8), 0);
});

test("bad totals never produce NaN", () => {
  assert.equal(flowProgress(3, 0), 0);
  assert.equal(flowProgress(3, Number.NaN), 0);
  assert.equal(flowProgress(Number.NaN, 8), 0);
});

test("label clamps step into 1..total when the flow shrinks", () => {
  assert.deepEqual(flowStepLabel(5, 4), { step: 4, total: 4 });
  assert.deepEqual(flowStepLabel(0, 8), { step: 1, total: 8 });
  assert.deepEqual(flowStepLabel(3, 0), { step: 1, total: 1 });
});
