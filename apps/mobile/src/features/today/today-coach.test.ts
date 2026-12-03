import assert from "node:assert/strict";
import { test } from "node:test";

import { COACH_LINE_MAX_WORDS, heroStats, todayCoach } from "./today-coach";

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

test("todayCoach: every state has a pose and a line of eight words or fewer", () => {
  const states = [
    { hasWorkout: true, workoutDone: false, minutes: 45 },
    { hasWorkout: true, workoutDone: false, minutes: 0 },
    { hasWorkout: true, workoutDone: true, minutes: 45 },
    { hasWorkout: false, workoutDone: false, minutes: 0 },
    { hasWorkout: true, workoutDone: false, minutes: 45, missedYesterday: true },
    { hasWorkout: true, workoutDone: false, minutes: Number.NaN },
  ];
  for (const s of states) {
    const c = todayCoach(s);
    assert.ok(c.line.length > 0);
    assert.ok(words(c.line) <= COACH_LINE_MAX_WORDS, c.line);
    assert.ok(!c.line.includes("NaN"), c.line);
    assert.ok(!c.line.endsWith("."), "short strings end without a period");
  }
});

test("todayCoach: pose follows the day", () => {
  assert.equal(todayCoach({ hasWorkout: true, workoutDone: false, minutes: 45 }).pose, "idle");
  assert.equal(todayCoach({ hasWorkout: true, workoutDone: true, minutes: 45 }).pose, "celebrate");
  assert.equal(todayCoach({ hasWorkout: false, workoutDone: false, minutes: 0 }).pose, "rest");
  assert.equal(todayCoach({ hasWorkout: true, workoutDone: false, minutes: 30, missedYesterday: true }).pose, "sad");
});

test("todayCoach: minutes show only when known", () => {
  assert.equal(todayCoach({ hasWorkout: true, workoutDone: false, minutes: 45 }).line, "45 minutes. No excuses");
  assert.equal(todayCoach({ hasWorkout: true, workoutDone: false, minutes: 0 }).line, "Your session is ready");
});

test("heroStats: numbers first, null when there are none", () => {
  assert.equal(heroStats(45, 11), "45 min · 11 sets");
  assert.equal(heroStats(45, 0), "45 min");
  assert.equal(heroStats(0, 0), null);
  assert.equal(heroStats(Number.NaN, 9), "9 sets");
});

test("todayCoach: a miss followed by a rest day does not promise a session", () => {
  const c = todayCoach({ hasWorkout: false, workoutDone: false, minutes: 0, missedYesterday: true });
  assert.equal(c.pose, "sad");
  assert.equal(c.line, "Missed yesterday. Rest, then we go");
  assert.ok(words(c.line) <= COACH_LINE_MAX_WORDS);
});

test("todayCoach: a finished workout beats yesterday's miss", () => {
  assert.equal(todayCoach({ hasWorkout: true, workoutDone: true, minutes: 45, missedYesterday: true }).pose, "celebrate");
});
