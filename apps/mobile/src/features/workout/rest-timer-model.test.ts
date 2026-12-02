import assert from "node:assert/strict";
import { test } from "node:test";

import {
  IDLE_REST,
  isResting,
  pauseRest,
  restPct,
  restRemaining,
  restWord,
  resumeRest,
  skipRest,
  startRest,
} from "./rest-timer-model";

test("idle shows the prescription", () => {
  assert.equal(restRemaining(IDLE_REST, 5000, 90), 90);
  assert.equal(restWord(IDLE_REST, 90), "REST");
  assert.equal(isResting(IDLE_REST, 5000), false);
});

test("counts down from timestamps and flips to GO", () => {
  const s = startRest(1000, 90);
  assert.equal(restRemaining(s, 1000, 90), 90);
  assert.equal(restRemaining(s, 1000 + 30_500, 90), 60);
  assert.equal(isResting(s, 1000 + 30_500), true);
  assert.equal(restWord(s, 60), "REST");
});

test("background → foreground: time spent suspended still counts", () => {
  const s = startRest(1000, 90);
  // App backgrounded for 2 minutes: no ticks ran, the end timestamp still decides.
  const back = 1000 + 120_000;
  assert.equal(restRemaining(s, back, 90), 0);
  assert.equal(restWord(s, restRemaining(s, back, 90)), "GO");
  assert.equal(isResting(s, back), false);
});

test("the ring fills against the prescription the rest started with", () => {
  // Last set of exercise A (90 s) logged → next exercise prescribes 60 s; ring stays on 90.
  const s = startRest(0, 90);
  assert.equal(s.totalSec, 90);
  assert.equal(restPct(restRemaining(s, 45_000, 60), s.totalSec), 50);
});

test("pause freezes and resume continues", () => {
  const s = startRest(0, 90);
  const p = pauseRest(s, 30_000);
  assert.equal(restRemaining(p, 999_999, 90), 60);
  const r = resumeRest(p, 100_000);
  assert.equal(restRemaining(r, 110_000, 90), 50);
  assert.equal(pauseRest(IDLE_REST, 0), IDLE_REST);
  // Double pause / resume without pause are no-ops.
  assert.equal(pauseRest(p, 50_000), p);
  assert.equal(resumeRest(s, 50_000), s);
});

test("skip rest ends the countdown at GO, also while paused", () => {
  const s = startRest(0, 90);
  const k = skipRest(s);
  assert.equal(restRemaining(k, 10_000, 90), 0);
  assert.equal(restWord(k, 0), "GO");
  assert.equal(isResting(k, 10_000), false);
  assert.equal(skipRest(IDLE_REST), IDLE_REST);
  const paused = skipRest(pauseRest(s, 10_000));
  assert.equal(restWord(paused, restRemaining(paused, 0, 90)), "GO");
  // Pausing a skipped rest keeps GO.
  assert.equal(pauseRest(k, 20_000), k);
});

test("a new set restarts the rest after a skip", () => {
  const k = skipRest(startRest(0, 90));
  const s = startRest(50_000, 60);
  assert.equal(k.skipped, true);
  assert.equal(s.skipped, false);
  assert.equal(restRemaining(s, 50_000, 60), 60);
});

test("zero or negative prescription goes straight to GO", () => {
  const s = startRest(0, 0);
  assert.equal(restRemaining(s, 0, 0), 0);
  assert.equal(restWord(s, 0), "GO");
  assert.equal(restRemaining(startRest(0, -5), 0, 0), 0);
  assert.equal(restRemaining(IDLE_REST, 0, -5), 0);
});

test("restPct clamps", () => {
  assert.equal(restPct(45, 90), 50);
  assert.equal(restPct(0, 90), 0);
  assert.equal(restPct(10, 0), 0);
  assert.equal(restPct(200, 90), 100);
});
