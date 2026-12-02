import assert from "node:assert/strict";
import { test } from "node:test";

import { fillPercent, flowProgress, flowStepLabel, headerA11yLabel, headerSegments } from "./flow-header-model";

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

test("v3 segments: proportional weights, per-section fill, active = furthest with progress", () => {
  const segs = headerSegments([
    { id: "you", size: 10, done: 3 },
    { id: "training", size: 5, done: 0 },
    { id: "plan", size: 5, done: 0 },
  ]);
  assert.deepEqual(segs.map((s) => s.weight), [0.5, 0.25, 0.25]);
  assert.deepEqual(segs.map((s) => s.fill), [0.3, 0, 0]);
  assert.deepEqual(segs.map((s) => s.label), ["YOU", "TRAINING", "PLAN"]);
  assert.deepEqual(segs.map((s) => s.active), [true, false, false]);
  const last = headerSegments([
    { id: "you", size: 6, done: 6 },
    { id: "training", size: 4, done: 4 },
    { id: "plan", size: 4, done: 4 },
  ]);
  assert.deepEqual(last.map((s) => s.active), [false, false, true]);
});

test("v3 segments: empty sections weigh 0 and never NaN", () => {
  const segs = headerSegments([
    { id: "you", size: 0, done: 0 },
    { id: "training", size: 0, done: 0 },
    { id: "plan", size: 0, done: 0 },
  ]);
  assert.ok(segs.every((s) => s.weight === 0 && s.fill === 0));
});

test("a11y label speaks the count the header never shows (PM: no visible n/N)", () => {
  assert.equal(headerA11yLabel(7, 20, "you"), "Question 7 of 20, You");
  assert.equal(headerA11yLabel(25, 20, "plan"), "Question 20 of 20, Plan");
});
