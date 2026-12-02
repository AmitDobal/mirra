import assert from "node:assert/strict";
import { test } from "node:test";

import { POSTER_HOLD_MS, clipMode, entranceDelay, posterEndDelay, shouldPlay } from "./motion-model";

test("reduced motion always shows the poster", () => {
  assert.equal(clipMode({ nativeAvailable: true, reducedMotion: true, failed: false }), "poster");
});

test("missing native module or player error falls back to poster", () => {
  assert.equal(clipMode({ nativeAvailable: false, reducedMotion: false, failed: false }), "poster");
  assert.equal(clipMode({ nativeAvailable: true, reducedMotion: false, failed: true }), "poster");
});

test("video only when available, motion allowed, no failure", () => {
  assert.equal(clipMode({ nativeAvailable: true, reducedMotion: false, failed: false }), "video");
});

test("plays only when wanted, focused and foreground", () => {
  const base = { mode: "video", playing: true, focused: true, appActive: true } as const;
  assert.equal(shouldPlay(base), true);
  assert.equal(shouldPlay({ ...base, focused: false }), false);
  assert.equal(shouldPlay({ ...base, appActive: false }), false);
  assert.equal(shouldPlay({ ...base, playing: false }), false);
  assert.equal(shouldPlay({ ...base, mode: "poster" }), false);
});

test("poster once-clips still end after the hold; loops never end", () => {
  assert.equal(posterEndDelay("poster", false, true), POSTER_HOLD_MS);
  assert.equal(posterEndDelay("poster", true, true), null);
  assert.equal(posterEndDelay("poster", false, false), null);
  assert.equal(posterEndDelay("video", false, true), null);
});

test("entrance stagger is 30 ms, capped at 6 items, off under reduced motion", () => {
  assert.deepEqual([0, 1, 5].map((i) => entranceDelay(i, false)), [0, 30, 150]);
  assert.equal(entranceDelay(6, false), null);
  assert.equal(entranceDelay(-1, false), null);
  assert.equal(entranceDelay(0, true), null);
});
