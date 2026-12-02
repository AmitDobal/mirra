import assert from "node:assert/strict";
import { test } from "node:test";

import {
  VOLT_IDLE,
  clipFor,
  isCurrent,
  isOneShot,
  react,
  reducedPoseTime,
  settle,
  settleAfterMs,
} from "./volt-machine";
import { type VoltClip, clipDuration, clipIndex, poseAt } from "./volt-pose";

test("cheer then think 50 ms later ends in think; the stale cheer settle is dropped", () => {
  const cheer = react(VOLT_IDLE, "cheer", 1000);
  const think = react(cheer, "think", 1050);
  assert.equal(think.state, "think");
  assert.equal(settle(think, cheer.token), think);
  assert.equal(isCurrent(think, cheer.token), false);
});

test("same frame: higher priority wins (celebrate > cheer > nudge > think > idle)", () => {
  const cel = react(VOLT_IDLE, "celebrate", 1000);
  assert.equal(react(cel, "cheer", 1005).state, "celebrate");
  const cheer = react(VOLT_IDLE, "cheer", 1000);
  assert.equal(react(cheer, "nudge", 1008).state, "cheer");
  assert.equal(react(cheer, "celebrate", 1008).state, "celebrate");
  const nudge = react(VOLT_IDLE, "nudge", 1000);
  assert.equal(react(nudge, "think", 1001).state, "nudge");
  // Next frame: the newest request wins.
  assert.equal(react(cel, "idle", 1020).state, "idle");
});

test("one-shots settle to idle with a fresh token; holds never settle", () => {
  const cheer = react(VOLT_IDLE, "cheer", 0, "lose_fat");
  const done = settle(cheer, cheer.token);
  assert.equal(done.state, "idle");
  assert.equal(done.goal, null);
  assert.ok(done.token > cheer.token);
  assert.equal(settle(done, cheer.token), done, "double settle is a no-op");
  const think = react(VOLT_IDLE, "think", 0);
  assert.equal(settle(think, think.token), think);
  assert.equal(settleAfterMs("think"), null);
  assert.equal(settleAfterMs("idle"), null);
  for (const s of ["cheer", "celebrate", "nudge"] as const) {
    assert.ok(isOneShot(s));
    assert.ok((settleAfterMs(s) ?? 0) >= clipDuration(clipFor(s)) * 1000);
  }
});

test("every accepted request bumps the token (a repeated cheer replays)", () => {
  const a = react(VOLT_IDLE, "cheer", 0);
  const b = react(a, "cheer", 100);
  assert.equal(b.token, a.token + 1);
});

test("goal flavours map to the spec goal clips, on cheer only", () => {
  assert.equal(clipFor("cheer", "lose_fat"), "goal-lose-fat");
  assert.equal(clipFor("cheer", "build_muscle"), "goal-build-muscle");
  assert.equal(clipFor("cheer", "recomp"), "goal-recomp");
  assert.equal(clipFor("cheer", "performance"), "goal-strength");
  assert.equal(clipFor("cheer", "consistent"), "goal-consistency");
  assert.equal(clipFor("think", "lose_fat"), "think");
  assert.equal(react(VOLT_IDLE, "nudge", 0, "recomp").goal, null);
});

test("reduced motion: static pose per state matches arch §4.2", () => {
  const at = (clip: VoltClip) => poseAt(clipIndex(clip), reducedPoseTime(clip));
  const idle = at("idle");
  assert.equal(idle.happy, 0);
  assert.equal(idle.rot, 0);
  assert.equal(at("cheer").happy, 1, "cheer: happy eyes");
  const cel = at("celebrate");
  assert.equal(cel.happy, 1, "celebrate: happy eyes");
  assert.equal(cel.ring, 1, "celebrate: lime ring drawn");
  assert.equal(cel.ring2, 1, "celebrate: lavender ring drawn");
  const think = at("think");
  assert.ok(think.lookY < 0, "think: eyes up");
  assert.ok(think.rot < 0, "think: tilted");
  assert.equal(think.dots, 1, "think: dots shown");
  const nudge = at("nudge");
  assert.ok(nudge.lookX > 0, "nudge: eyes right");
  assert.equal(nudge.arrow, 1, "nudge: arrow shown");
  assert.equal(nudge.arrowPush, 0, "nudge: arrow at rest");
  for (const goal of ["goal-lose-fat", "goal-build-muscle", "goal-recomp", "goal-consistency"] as const) {
    assert.equal(at(goal).happy, 1, `${goal}: ends happy`);
  }
  assert.ok(at("goal-strength").focus > 0.5, "strength: determined eyes");
});

test("celebrate ends on idle t = 0, so the HF clip and the live Volt hand off without a pop", () => {
  const end = poseAt(clipIndex("celebrate"), 99);
  const idle = poseAt(clipIndex("idle"), 0);
  for (const ch of ["y", "sx", "sy", "rot", "lookX", "lookY", "lid", "happy", "glow"] as const) {
    assert.ok(Math.abs(end[ch] - idle[ch]) < 1e-9, ch);
  }
  assert.equal(end.ringFade, 1, "rings faded out");
});
