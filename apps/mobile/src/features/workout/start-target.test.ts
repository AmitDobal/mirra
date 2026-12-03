import assert from "node:assert/strict";
import { test } from "node:test";

import { hasLiveSession, localWorkoutId, sessionTarget } from "./start-target";

test("a plan workout opens its session with workoutId", () => {
  assert.deepEqual(sessionTarget("wk_123"), { workoutId: "wk_123" });
  assert.equal(localWorkoutId(sessionTarget("wk_123")), "wk_123");
});

test("a workout from My workouts opens with templateId; offline it has no plan workout", () => {
  assert.deepEqual(sessionTarget("tpl:tpl_abc"), { templateId: "tpl_abc" });
  assert.equal(localWorkoutId(sessionTarget("tpl:tpl_abc")), null);
});

test("a bare prefix is not a template id", () => {
  assert.deepEqual(sessionTarget("tpl:"), { workoutId: "tpl:" });
});

test("live = open or still opening, and not finished", () => {
  assert.equal(hasLiveSession({ sessionId: null, sessionSource: "none", finished: false }), false);
  assert.equal(hasLiveSession({ sessionId: null, sessionSource: "pending", finished: false }), true);
  assert.equal(hasLiveSession({ sessionId: "s1", sessionSource: "api", finished: false }), true);
  assert.equal(hasLiveSession({ sessionId: "s1", sessionSource: "api", finished: true }), false);
});
