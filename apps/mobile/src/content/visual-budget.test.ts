import assert from "node:assert/strict";
import { test } from "node:test";

import { EXERCISE_DETAIL_COPY } from "./exercise-detail";
import { FUEL_COPY, LOG_MEAL_COPY } from "./fuel";
import { GOAL_COPY } from "./goal";
import { MEAL_RESULT_COPY, MEAL_SCAN_COPY } from "./meal-snap";
import { DETAILS_COPY, YOU_COPY } from "./profile";
import { HISTORY_COPY } from "./history";
import { PLAN_CHAT_COPY } from "./plan-chat";
import { COMPARE_COPY, PROGRESS_COPY } from "./progress";
import { RANK_COPY } from "./rank";
import { REBUILD_COPY } from "./rebuild";
import { MUSCLE_DETAIL_COPY, STRENGTH_MAP_COPY, TIER_LADDER_COPY } from "./strength";
import { overBudget, VISUAL_BUDGET, visualWords, type VisualCopy, type VisualScreenId } from "./visual-budget";
import { COMPLETE_COPY, LIVE_COPY } from "./workout-copy";
import { CHECKIN_COPY, CHECKIN_RESULT_COPY } from "./checkin";
import { ALERTS_COPY } from "./alerts";
import { PAYWALL_COPY } from "./paywall-copy";

/**
 * Registry: later r4 tickets (AMI-203..214) add their screen's copy strings here.
 * Each entry must stay within `VISUAL_BUDGET[id]`.
 */
const REGISTRY: Partial<Record<VisualScreenId, VisualCopy>> = {
  fuel: FUEL_COPY,
  logMeal: LOG_MEAL_COPY,
  liveWorkout: LIVE_COPY,
  workoutComplete: COMPLETE_COPY,
  mealScan: MEAL_SCAN_COPY,
  mealResult: MEAL_RESULT_COPY,
  nutritionHistory: HISTORY_COPY,
  progress: PROGRESS_COPY,
  compare: COMPARE_COPY,
  goal: GOAL_COPY,
  strengthMap: STRENGTH_MAP_COPY,
  muscleDetail: MUSCLE_DETAIL_COPY,
  tierLadder: TIER_LADDER_COPY,
  rank: RANK_COPY,
  exerciseDetail: EXERCISE_DETAIL_COPY,
  checkIn: CHECKIN_COPY,
  checkInResult: CHECKIN_RESULT_COPY,
  you: YOU_COPY,
  personalDetails: DETAILS_COPY,
  planChat: PLAN_CHAT_COPY,
  rebuild: REBUILD_COPY,
  alerts: ALERTS_COPY,
  paywall: PAYWALL_COPY,
};

test("visualWords ignores numbers, units and symbols", () => {
  assert.equal(visualWords(["Left today", "1,200 kcal", "Snap meal", "12 min · 3 sets"]), 5);
  assert.equal(visualWords([]), 0);
});

test("overBudget flags only screens above their budget", () => {
  const over = overBudget({ compare: ["one two three four five six seven eight nine"], goal: ["Goal"] });
  assert.deepEqual(over, [{ id: "compare", words: 9, max: VISUAL_BUDGET.compare }]);
});

test("registered screen copy fits its budget", () => {
  assert.deepEqual(overBudget(REGISTRY), []);
});
