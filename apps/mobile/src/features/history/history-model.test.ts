import assert from "node:assert/strict";
import { test } from "node:test";

import { HISTORY_TTL_MS, historyCacheKey, isFresh, isUsableEntry } from "./history-cache";
import {
  canShiftForward,
  fromRollups,
  hasAnyData,
  historyWindow,
  mergeSummaries,
  shiftAnchor,
  windowLabel,
} from "./history-model";

test("week window is Monday–Sunday and labelled like s54", () => {
  const w = historyWindow("week", "2026-12-03");
  assert.equal(w.from, "2026-11-30");
  assert.equal(w.to, "2026-12-06");
  assert.equal(w.dates.length, 7);
  assert.equal(windowLabel("week", w), "Nov 30 – Dec 6");
});

test("day and month windows; month handles 28/31 days", () => {
  assert.deepEqual(historyWindow("day", "2026-12-03").dates, ["2026-12-03"]);
  assert.equal(historyWindow("month", "2026-02-14").dates.length, 28);
  assert.equal(historyWindow("month", "2026-12-31").to, "2026-12-31");
  assert.equal(windowLabel("month", historyWindow("month", "2026-12-03")), "December 2026");
  assert.equal(windowLabel("day", historyWindow("day", "2026-12-03")), "Thu, Dec 3");
});

test("Next is disabled at today for every range, enabled in the past", () => {
  const today = "2026-12-03";
  assert.equal(canShiftForward("day", today, today), false);
  assert.equal(canShiftForward("week", today, today), false);
  assert.equal(canShiftForward("month", today, today), false);
  assert.equal(canShiftForward("day", "2026-12-02", today), true);
  assert.equal(canShiftForward("week", "2026-11-26", today), true);
  assert.equal(canShiftForward("month", "2026-11-03", today), true);
});

test("shift moves one window and crosses month / year edges", () => {
  assert.equal(shiftAnchor("day", "2026-12-31", 1), "2027-01-01");
  assert.equal(shiftAnchor("week", "2026-12-03", -1), "2026-11-26");
  assert.equal(shiftAnchor("month", "2026-01-31", -1), "2025-12-01");
});

test("windows are pure date math: same answer in any device timezone", () => {
  // Run under TZ=Pacific/Kiritimati and TZ=America/Los_Angeles too (see AMI-205 notes).
  const w = historyWindow("week", "2026-03-08"); // US DST starts this Sunday
  assert.equal(w.from, "2026-03-02");
  assert.equal(w.to, "2026-03-08");
  assert.equal(new Set(w.dates).size, 7);
});

test("API payload with gaps is zero-filled; workouts series wins for minutes", () => {
  const w = historyWindow("week", "2026-12-03");
  const n = {
    series: [
      { date: "2026-11-30", kcalIn: 2100, kcalTarget: 2200, proteinG: 150, carbsG: 200, fatG: 60, workoutMinutes: 0 },
      { date: "2026-12-02", kcalIn: 0, kcalTarget: 0, proteinG: 0, carbsG: 0, fatG: 0, workoutMinutes: 10 },
    ],
  };
  const days = mergeSummaries(w, n as never, { series: [{ date: "2026-12-02", minutes: 45 }] } as never);
  assert.equal(days.length, 7);
  assert.equal(days[0]?.logged, true);
  assert.equal(days[1]?.logged, false);
  assert.equal(days[2]?.workoutMinutes, 45);
  assert.equal(days[2]?.kcalTarget, null);
  assert.equal(hasAnyData(days), true);
});

test("offline: empty rollup cache gives an empty, zero-filled window (no crash)", () => {
  const days = fromRollups(historyWindow("week", "2026-12-03"), []);
  assert.equal(days.length, 7);
  assert.equal(hasAnyData(days), false);
});

test("cache: fresh for 1h, stale after, empty entries never reused, clock skew is stale", () => {
  const now = 1_000_000_000;
  assert.equal(isFresh(now - 1000, now), true);
  assert.equal(isFresh(now - HISTORY_TTL_MS, now), false);
  assert.equal(isFresh(now + 5000, now), false);
  assert.equal(isFresh(null, now), false);
  assert.equal(isUsableEntry({ days: [], workouts: null, fetchedAt: now }, now), false);
  assert.equal(historyCacheKey("week", "2026-12-03"), "week|2026-12-03");
  // After a meal log, `invalidate()` empties `cacheByKey`: a missing entry is never reused.
  assert.equal(isUsableEntry(undefined, now), false);
});
