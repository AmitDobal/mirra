import assert from "node:assert/strict";
import { test } from "node:test";

import { formatClock, livePose, liveProgress, ringSize } from "./live-model";

test("livePose: cheer beats everything, pause beats rest, a due set means push", () => {
  assert.equal(livePose({ cheering: true, paused: true, resting: true }), "cheer");
  assert.equal(livePose({ cheering: false, paused: true, resting: true }), "idle");
  assert.equal(livePose({ cheering: false, paused: false, resting: true }), "rest");
  assert.equal(livePose({ cheering: false, paused: false, resting: false }), "push");
});

test("liveProgress: moves per set, clamps bad input", () => {
  const base = { exerciseIndex: 0, exerciseCount: 4, setsDone: 0, setsTotal: 3 };
  assert.equal(liveProgress(base), 0);
  assert.equal(liveProgress({ ...base, setsDone: 3 }), 0.25);
  assert.equal(liveProgress({ ...base, exerciseIndex: 3, setsDone: 3 }), 1);
  assert.equal(liveProgress({ ...base, exerciseIndex: 9, setsDone: 99 }), 1);
  assert.equal(liveProgress({ ...base, exerciseCount: 0 }), 0);
  assert.equal(liveProgress({ ...base, setsTotal: 0, exerciseIndex: 2 }), 0.5);
  assert.equal(liveProgress({ ...base, setsDone: Number.NaN, exerciseIndex: Number.NaN }), 0);
});

test("ringSize: short phones get the small ring", () => {
  assert.equal(ringSize(667), 104);
  assert.equal(ringSize(874), 132);
  assert.equal(ringSize(Number.NaN), 132);
});

test("formatClock: zero padded, safe on bad input", () => {
  assert.equal(formatClock(0), "00:00");
  assert.equal(formatClock(90), "01:30");
  assert.equal(formatClock(3725), "62:05");
  assert.equal(formatClock(Number.NaN), "00:00");
  assert.equal(formatClock(-4), "00:00");
});
