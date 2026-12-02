import assert from "node:assert/strict";
import { test } from "node:test";

import type { CurrentPlan, PlanDay } from "../../lib/api/types.ts";
import {
  movedCount,
  rebuildMetrics,
  rebuildTiles,
  scheduleRows,
  weekDates,
  weekStrip,
  weekdayOf,
  windowDays,
} from "./rebuild-view.ts";

const lift = (date: string, title: string, sets = 3): PlanDay => ({
  id: `d-${date}`,
  dayIndex: 0,
  date,
  kind: "lift",
  workout: {
    id: `w-${date}`,
    title,
    durationMin: 45,
    exercises: [{ id: "e", name: "Squat", targetSets: sets, targetReps: "8" }],
  },
});
const rest = (date: string): PlanDay => ({ id: `d-${date}`, dayIndex: 0, date, kind: "rest", label: "rest" });
const plan = (days: PlanDay[], kcal = 2900, version = 1): CurrentPlan => ({
  id: `p${version}`,
  version,
  status: "ready",
  weekStart: "2026-11-02",
  summary: { kcalTarget: kcal },
  days,
});

// Week of Mon 2026-11-02; QA ran on Wed 11-04. Mon/Wed/Fri lifts shift to Tue/Thu/Sat.
const before = plan([
  lift("2026-11-02", "Upper"),
  rest("2026-11-03"),
  lift("2026-11-04", "Lower"),
  rest("2026-11-05"),
  lift("2026-11-06", "Full"),
  rest("2026-11-07"),
  rest("2026-11-08"),
]);
const after = plan(
  [
    rest("2026-11-02"),
    lift("2026-11-03", "Upper"),
    rest("2026-11-04"),
    lift("2026-11-05", "Lower"),
    rest("2026-11-06"),
    lift("2026-11-07", "Full", 4),
    rest("2026-11-08"),
  ],
  2750,
  2,
);
const TODAY = "2026-11-04";

test("weekdayOf reads the calendar date, not the device timezone", () => {
  assert.equal(weekdayOf("2026-11-04"), "WED");
  assert.equal(weekdayOf("2026-11-08"), "SUN");
  assert.equal(weekdayOf("bad"), "");
});

test("windowDays: upcoming days, falls back to the first days when all are past", () => {
  assert.deepEqual(
    windowDays(after, TODAY).map((d) => d.date),
    ["2026-11-04", "2026-11-05", "2026-11-06", "2026-11-07"],
  );
  assert.equal(windowDays(after, "2026-12-01")[0]?.date, "2026-11-02");
  assert.equal(windowDays(null, TODAY).length, 0);
});

test("metrics: volume match, kcal delta, shortest recovery gap", () => {
  const m = rebuildMetrics(after, before, TODAY);
  assert.equal(m.sets, 10);
  assert.equal(m.volumeMatchPct, 111);
  assert.equal(m.kcalDelta, -150);
  assert.equal(m.recoveryHours, 48);
});

test("weekDates: Monday → Sunday of today's week, across a month edge", () => {
  assert.deepEqual(weekDates(TODAY), [
    "2026-11-02",
    "2026-11-03",
    "2026-11-04",
    "2026-11-05",
    "2026-11-06",
    "2026-11-07",
    "2026-11-08",
  ]);
  assert.equal(weekDates("2026-11-08")[0], "2026-11-02");
  assert.deepEqual(weekDates("2026-12-02").slice(0, 2), ["2026-11-30", "2026-12-01"]);
});

test("s66 strips: past lift done, moved lift ✕, lift turned rest = moon, upcoming lift = session", () => {
  const strip = weekStrip(before, after, TODAY);
  assert.deepEqual(
    strip.map((d) => [d.old, d.next]),
    [
      ["done", "free"],
      ["free", "done"],
      ["moved", "rest"],
      ["free", "session"],
      ["moved", "rest"],
      ["free", "session"],
      ["free", "free"],
    ],
  );
  assert.equal(strip.filter((d) => d.isToday).length, 1);
  assert.equal(strip[2]?.isToday, true);
});

test("strips with no rebuild (same plan) never show moves; empty plans are all free", () => {
  assert.ok(weekStrip(before, before, TODAY).every((d) => d.old !== "moved" && d.next !== "rest"));
  assert.ok(weekStrip(null, null, TODAY).every((d) => d.old === "free" && d.next === "free"));
});

test("moved count = upcoming dates whose slot changed", () => {
  assert.equal(movedCount(after, before, TODAY), 4);
  assert.equal(movedCount(before, before, TODAY), 0);
  assert.equal(movedCount(null, before, TODAY), 0);
});

test("schedule rows: lifts with Moved chip, changed rest days kept, unchanged rest dropped", () => {
  const rows = scheduleRows(after, before, TODAY);
  assert.deepEqual(
    rows.map((r) => [r.day, r.rest ? "rest" : r.title, r.minutes, r.moved]),
    [
      ["Wed", "rest", null, true],
      ["Thu", "Lower", 45, true],
      ["Fri", "rest", null, true],
      ["Sat", "Full", 45, true],
    ],
  );
  const same = scheduleRows(before, before, TODAY);
  assert.deepEqual(
    same.map((r) => [r.day, r.moved]),
    [
      ["Wed", false],
      ["Fri", false],
    ],
  );
  assert.deepEqual(scheduleRows(null, before, TODAY), []);
});

test("tiles: volume %, kcal bar vs before, recovery bar vs 48 h; unknowns stay safe", () => {
  const t = rebuildTiles(rebuildMetrics(after, before, TODAY));
  assert.deepEqual(t, { volumePct: 111, kcal: 2750, kcalPct: 95, recoveryHours: 48, recoveryPct: 100 });
  const empty = rebuildTiles({ sets: 0, volumeMatchPct: null, kcal: null, kcalDelta: null, recoveryHours: null });
  assert.deepEqual(empty, { volumePct: 100, kcal: null, kcalPct: 100, recoveryHours: null, recoveryPct: 0 });
});
