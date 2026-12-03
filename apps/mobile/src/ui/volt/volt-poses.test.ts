import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { POSE_META, VOLT_POSES, poseForEvent, toPose, todayPose } from "./volt-poses";

const ASSETS = join(dirname(fileURLToPath(import.meta.url)), "../../../assets/volt");
/** Per-pose budget: 7 poses stay under ~420 KB in the bundle. */
const POSE_BUDGET_BYTES = 60 * 1024;

test("every pose has meta and a shipped WebP inside the byte budget", () => {
  for (const pose of VOLT_POSES) {
    assert.ok(POSE_META[pose].label.length > 0, pose);
    const file = join(ASSETS, `volt-${pose}.webp`);
    assert.ok(existsSync(file), `missing ${file}`);
    assert.ok(statSync(file).size <= POSE_BUDGET_BYTES, `${pose} is ${statSync(file).size} bytes`);
  }
});

test("only calm poses breathe; only wins hop", () => {
  assert.equal(POSE_META.idle.breathes, true);
  assert.equal(POSE_META.push.breathes, false);
  assert.equal(POSE_META.celebrate.hopsOnEnter, true);
  assert.equal(POSE_META.sad.hopsOnEnter, false);
});

test("poseForEvent maps product events", () => {
  assert.equal(poseForEvent("set-logged"), "cheer");
  assert.equal(poseForEvent("rest-timer"), "rest");
  assert.equal(poseForEvent("ai-working"), "think");
  assert.equal(poseForEvent("missed-day"), "sad");
});

test("toPose falls back to idle on unknown input", () => {
  assert.equal(toPose("cheer"), "cheer");
  assert.equal(toPose("dance"), "idle");
  assert.equal(toPose(null), "idle");
  assert.equal(toPose(7), "idle");
});

test("todayPose: win beats miss, miss beats rest day, rest day beats idle", () => {
  assert.equal(todayPose({ workoutDone: true, hasWorkout: true, missedYesterday: true }), "celebrate");
  assert.equal(todayPose({ workoutDone: false, hasWorkout: true, missedYesterday: true }), "sad");
  assert.equal(todayPose({ workoutDone: false, hasWorkout: false, missedYesterday: false }), "rest");
  assert.equal(todayPose({ workoutDone: false, hasWorkout: true, missedYesterday: false }), "idle");
});
