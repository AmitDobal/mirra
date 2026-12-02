import assert from "node:assert/strict";
import { test } from "node:test";

import { IDLE_REST, pauseRest, restPct, restRemaining, restWord, resumeRest, startRest } from "./rest-timer-model";

test("idle shows the prescription", () => {
  assert.equal(restRemaining(IDLE_REST, 5000, 90), 90);
  assert.equal(restWord(IDLE_REST, 90), "REST");
});

test("counts down from timestamps and flips to GO", () => {
  const s = startRest(1000, 90);
  assert.equal(restRemaining(s, 1000, 90), 90);
  assert.equal(restRemaining(s, 1000 + 30_500, 90), 60);
  // App backgrounded for 2 minutes: still correct on return.
  assert.equal(restRemaining(s, 1000 + 120_000, 90), 0);
  assert.equal(restWord(s, 0), "GO");
});

test("pause freezes and resume continues", () => {
  const s = startRest(0, 90);
  const p = pauseRest(s, 30_000, 90);
  assert.equal(restRemaining(p, 999_999, 90), 60);
  const r = resumeRest(p, 100_000);
  assert.equal(restRemaining(r, 110_000, 90), 50);
  assert.equal(pauseRest(IDLE_REST, 0, 90), IDLE_REST);
});

test("restPct clamps", () => {
  assert.equal(restPct(45, 90), 50);
  assert.equal(restPct(0, 90), 0);
  assert.equal(restPct(10, 0), 0);
  assert.equal(restPct(200, 90), 100);
});
