import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { useOnboardingStore } from "../store";
import { bmiFloorKg, targetRange } from "./flow-defaults";

const st = () => useOnboardingStore.getState();

beforeEach(() => {
  st().reset();
  st().setWeightKg(80);
  st().setHeightCm(175);
});

test("setGoal fills the direction default: down 0.92w, up 1.04w, hold w", () => {
  st().setGoal("lose_fat");
  assert.equal(st().goalWeightKg, 74);
  st().setGoal("build_muscle");
  assert.equal(st().goalWeightKg, 83);
  st().setGoal("recomp");
  assert.equal(st().goalWeightKg, 80);
  st().setGoal("performance");
  assert.equal(st().goalWeightKg, null);
});

test("target ranges: down [BMI 18.5, w-1], up [w+1, 1.2w], hold w±3", () => {
  assert.deepEqual(targetRange("down", 80, 175), { min: bmiFloorKg(175), max: 79, initial: 74 });
  assert.equal(bmiFloorKg(175), 57);
  assert.deepEqual(targetRange("up", 80, 175), { min: 81, max: 96, initial: 83 });
  assert.deepEqual(targetRange("hold", 80, 175), { min: 77, max: 83, initial: 80 });
  // Already at the BMI floor: range collapses below w instead of inverting.
  const thin = targetRange("down", 55, 175);
  assert.ok(thin.min <= thin.max && thin.max === 54);
});

test("defaults never overwrite touched fields", () => {
  st().setGoal("lose_fat");
  st().setGoalWeightKg(75);
  st().setSessionMinutes(20);
  st().toggleTrainingDay(6);
  const days = [...st().trainingDays];
  st().setExperience("three_plus");
  st().setSex("male");
  st().setAge(35);
  st().setWeightKg(82);
  assert.equal(st().goalWeightKg, 75);
  assert.equal(st().sessionMinutes, 20);
  assert.deepEqual(st().trainingDays, days);
  // "Skip target weight" (null) is a touched choice too.
  st().setGoalWeightKg(null);
  st().setExperience("new");
  assert.equal(st().goalWeightKg, null);
});

test("untouched schedule follows experience, goal, and age band", () => {
  const MWF = [true, false, true, false, true, false, false];
  const MTTHF = [true, true, false, true, true, false, false];
  st().setAge(30);
  st().setGoal("build_muscle");
  st().setExperience("new");
  assert.deepEqual([st().trainingDays, st().sessionMinutes], [MWF, 30]);
  st().setExperience("some_months");
  assert.deepEqual([st().trainingDays, st().sessionMinutes], [MWF, 45]);
  st().setExperience("one_two_years");
  assert.deepEqual([st().trainingDays, st().sessionMinutes], [MTTHF, 45]);
  st().setExperience("three_plus");
  assert.deepEqual([st().trainingDays, st().sessionMinutes], [MTTHF, 60]);
  st().setGoal("performance");
  st().setExperience("one_two_years");
  assert.equal(st().sessionMinutes, 60);
  st().setGoal("consistent");
  assert.deepEqual([st().trainingDays, st().sessionMinutes], [MWF, 30]);
});

test("age guards: 55+ and minors cap the default session at 45 min", () => {
  st().setGoal("performance");
  st().setExperience("three_plus");
  st().setAge(30);
  assert.equal(st().sessionMinutes, 60);
  st().setAge(60);
  assert.equal(st().sessionMinutes, 45);
  st().setAge(16);
  assert.equal(st().sessionMinutes, 45);
});

test("under-18 guard: aggressive pace is forced back to steady, even when touched", () => {
  st().setGoal("lose_fat");
  st().setAge(30);
  st().setPace("aggressive");
  assert.equal(st().pace, "aggressive");
  st().setAge(16);
  assert.equal(st().pace, "steady");
  st().setPace("aggressive");
  assert.equal(st().pace, "steady");
});

test("under-18 guard: no mirror selfie is kept", () => {
  st().setAge(30);
  st().setMirrorUri("file:///selfie.jpg");
  st().setMirrorMedia("m1", "u1");
  st().setAge(16);
  assert.equal(st().mirrorUri, null);
  assert.equal(st().mirrorMediaId, null);
  assert.equal(st().mirrorSkipped, true);
});

test("goal change clears answers of now-hidden steps; defaults return when shown again", () => {
  st().setGoal("lose_fat");
  st().setGoalWeightKg(70);
  st().setPhysiqueTarget("lean_cut");
  st().toggleFocusArea("glutes");
  st().setGoal("consistent");
  assert.equal(st().goalWeightKg, null);
  assert.equal(st().physiqueTarget, null);
  assert.deepEqual(st().focusAreas, []);
  assert.equal(st().touched.goalWeightKg, undefined);
  st().setGoal("lose_fat");
  assert.equal(st().goalWeightKg, 74);
});

test("touched goal weight in the wrong direction resets to the new default", () => {
  st().setGoal("lose_fat");
  st().setGoalWeightKg(70);
  st().setGoal("build_muscle");
  assert.equal(st().goalWeightKg, 83);
  assert.equal(st().touched.goalWeightKg, undefined);
});

test("performance → other goal drops the strength baseline", () => {
  st().setGoal("performance");
  st().setExperience("one_two_years");
  st().setStrengthBaseline([{ lift: "bench_press", weightKg: 80, reps: 5 }]);
  st().setExperience("new");
  assert.equal(st().strengthBaseline, null);
});

test("cycleAware is female-only and dropped when sex changes", () => {
  st().setSex("female");
  st().setCycleAware(true);
  assert.equal(st().cycleAware, true);
  st().setSex("male");
  assert.equal(st().cycleAware, false);
  st().setCycleAware(true);
  assert.equal(st().cycleAware, false);
});

test("focus areas cap at 3", () => {
  for (const id of ["glutes", "legs", "core", "arms"] as const) st().toggleFocusArea(id);
  assert.deepEqual(st().focusAreas, ["glutes", "legs", "core"]);
  st().toggleFocusArea("legs");
  assert.deepEqual(st().focusAreas, ["glutes", "core"]);
});

test("reset clears touched and keeps AMI-180 commitment null", () => {
  st().setSessionMinutes(20);
  st().setCommitment({ committedAt: 1 });
  st().reset();
  assert.deepEqual(st().touched, {});
  assert.equal(st().commitment, null);
  assert.equal(st().sex, null);
});
