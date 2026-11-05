import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { color } from "@/theme/tokens";

import { VOLT_PALETTE, voltColor } from "./volt-colors";
import { VOLT_SIZES, bodyPath, eyesPath, voltBodyFrame, voltBox } from "./volt-geometry";
import { VOLT_BUBBLE_INSET, voltSpot } from "./volt-layout";
import { CHANNELS, VOLT_CLIPS, bezierAt, clipIndex, mixPose, poseAt } from "./volt-pose";
import { type VoltColorName, VOLT_SPEC } from "./volt-spec";

const JSON_PATH = new URL("../../../../../motion/volt/volt-spec.json", import.meta.url);
const tokens = color as unknown as Record<string, unknown>;

test("wrapper is the canonical JSON, not a copy", () => {
  assert.deepEqual(VOLT_SPEC, JSON.parse(readFileSync(JSON_PATH, "utf8")));
});

test("every spec colour names an existing theme token", () => {
  for (const name of Object.keys(VOLT_SPEC.colors) as VoltColorName[]) {
    const key = VOLT_SPEC.colors[name].rn;
    assert.equal(typeof tokens[key], "string", `${name} -> ${key}`);
    assert.equal(voltColor(name), tokens[key]);
  }
  for (const [, name] of VOLT_SPEC.geometry.rim.stops) assert.ok(VOLT_SPEC.colors[name], `rim stop ${name}`);
  assert.equal(VOLT_PALETTE.body, color.primaryFixed);
});

test("every app clip exists in the spec; channels are spec channels", () => {
  for (const id of VOLT_CLIPS) assert.ok(VOLT_SPEC.states[id], id);
  for (const ch of CHANNELS) assert.ok(ch in VOLT_SPEC.rest, ch);
});

test("bezier eases hit their ends; expoOut is front-loaded; linear is identity", () => {
  const out = [...VOLT_SPEC.eases.expoOut];
  assert.equal(bezierAt(out, 0), 0);
  assert.equal(bezierAt(out, 1), 1);
  assert.ok(bezierAt(out, 0.2) > 0.6);
  assert.ok(Math.abs(bezierAt([0, 0, 1, 1], 0.37) - 0.37) < 1e-4);
});

test("poses follow the spec keys and stay inside the spec limits", () => {
  const { scaleMin, scaleMax, hopMax, tiltMax } = VOLT_SPEC.limits;
  for (const id of VOLT_CLIPS) {
    const d = VOLT_SPEC.states[id].duration;
    for (let t = 0; t <= d; t += 1 / 30) {
      const p = poseAt(clipIndex(id), t);
      assert.ok(p.sx >= scaleMin - 1e-9 && p.sx <= scaleMax + 1e-9, `${id} sx ${p.sx}`);
      assert.ok(p.sy >= scaleMin - 1e-9 && p.sy <= scaleMax + 1e-9, `${id} sy ${p.sy}`);
      assert.ok(Math.abs(p.y) <= hopMax + 1e-9, `${id} y`);
      assert.ok(Math.abs(p.rot) <= tiltMax + 1e-9, `${id} rot`);
    }
  }
  const cheer = clipIndex("cheer");
  assert.equal(poseAt(cheer, 0.38).y, -8, "cheer hop peak = spec key");
  assert.equal(poseAt(cheer, 9).happy, 1, "one-shot holds its last pose");
  const idle = clipIndex("idle");
  assert.ok(Math.abs(poseAt(idle, 4.5).sy - poseAt(idle, 0.5).sy) < 1e-9, "loop wraps");
});

test("crossfade blends channels and returns the target at k = 1", () => {
  const a = poseAt(clipIndex("idle"), 0);
  const b = poseAt(clipIndex("celebrate"), 99);
  assert.equal(mixPose(a, b, 1), b);
  assert.equal(mixPose(a, b, 0.5).ring, 0.5);
});

test("geometry: finite paths; box and spots line up with arch §4.3", () => {
  const p = poseAt(clipIndex("cheer"), 0.3);
  assert.doesNotMatch(bodyPath(p) + eyesPath(p, 1), /NaN|Infinity/);
  assert.ok(Math.abs(voltBodyFrame(VOLT_SIZES.md).height - VOLT_SIZES.md) < 1e-9);
  assert.ok(Math.abs(voltBox(VOLT_SIZES.lg) - (120 * 120) / 56) < 1e-9);
  const win = { width: 390, height: 844 };
  const f = voltBodyFrame(VOLT_SIZES.lg);
  const quiz = voltSpot({ slot: "quiz", window: win, quizTop: 160 });
  const c = (quiz.box / 2) * (1 - quiz.scale);
  assert.ok(Math.abs(quiz.x + c + f.left * quiz.scale - 20) < 1e-9, "quiz body at x = 20");
  assert.ok(Math.abs(quiz.y + c + f.top * quiz.scale - 160) < 1e-9, "quiz body at header + 20");
  const center = voltSpot({ slot: "center", window: win, quizTop: 160 });
  assert.equal(center.scale, 1);
  assert.ok(Math.abs(center.x + f.left + f.width / 2 - 195) < 1e-9, "centred");
  assert.ok(Math.abs(center.y + f.top - 844 * 0.22) < 1e-9, "top at 22 %");
  assert.ok(VOLT_BUBBLE_INSET >= 76 && VOLT_BUBBLE_INSET <= 84, "bubble 12 pt right of Volt");
});
