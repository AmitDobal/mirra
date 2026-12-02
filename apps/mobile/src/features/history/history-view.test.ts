import assert from "node:assert/strict";
import { test } from "node:test";

import { computeKpis, macroAverages, type HistoryDay } from "./history-model";
import {
  avgDelta,
  barTick,
  chartView,
  growKey,
  macroRows,
  onTargetLabel,
  onTargetPct,
  targetDots,
} from "./history-view";

const day = (date: string, kcalIn: number, kcalTarget: number | null = 2200, extra: Partial<HistoryDay> = {}): HistoryDay => ({
  date,
  kcalIn,
  kcalTarget,
  workoutMinutes: 0,
  proteinG: 0,
  carbsG: 0,
  fatG: 0,
  logged: kcalIn > 0,
  ...extra,
});

// Mon Dec 7 – Sun Dec 13 2026.
const WEEK = ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"];

test("no history: every past day is a gap stub, no target line, no delta, N/A tiles", () => {
  const days = WEEK.map((d) => day(d, 0, null));
  const kpis = computeKpis(days, null);
  const v = chartView(days, "week", kpis.target, "2026-12-13");
  assert.deepEqual(v.bars.map((b) => b.kind), Array(7).fill("gap"));
  assert.ok(v.bars.every((b) => b.ratio === 0));
  assert.equal(v.targetRatio, null);
  assert.equal(avgDelta(kpis), null);
  assert.equal(onTargetLabel(kpis), "N/A");
  assert.equal(onTargetPct(kpis), 0);
  assert.deepEqual(macroRows(macroAverages(days), { protein: 175, carbs: 350, fat: 70 }).map((r) => r.value), [
    "N/A",
    "N/A",
    "N/A",
  ]);
});

test("one logged day only: one bar, the rest gaps, average equals that day", () => {
  const days = WEEK.map((d, i) => day(d, i === 2 ? 2050 : 0));
  const kpis = computeKpis(days, null);
  const v = chartView(days, "week", kpis.target, "2026-12-13");
  assert.deepEqual(v.bars.map((b) => b.kind), ["gap", "gap", "under", "gap", "gap", "gap", "gap"]);
  assert.equal(kpis.avgDaily, 2050);
  assert.equal(avgDelta(kpis), "−150");
  assert.equal(onTargetLabel(kpis), "1/1");
});

test("gaps mid-week stay gaps and days after today draw nothing", () => {
  const days = WEEK.map((d, i) => day(d, [2000, 0, 2300, 0, 0, 0, 0][i] ?? 0));
  const v = chartView(days, "week", 2200, "2026-12-10");
  assert.deepEqual(v.bars.map((b) => b.kind), ["under", "gap", "over", "gap", "future", "future", "future"]);
  assert.deepEqual(targetDots(days, "2026-12-10"), ["on", "none", "on", "none"]);
});

test("over-target days are lilac and never clip: tallest bar and target stay under the top", () => {
  const days = WEEK.map((d, i) => day(d, [2050, 1980, 2300, 2340, 1840, 2250, 2190][i] ?? 0));
  const kpis = computeKpis(days, null);
  const v = chartView(days, "week", kpis.target, "2026-12-13");
  assert.deepEqual(v.bars.map((b) => b.kind), ["under", "under", "over", "over", "under", "over", "under"]);
  assert.ok(v.bars.every((b) => b.ratio > 0 && b.ratio < 1));
  assert.ok(v.targetRatio !== null && v.targetRatio < 1);
  assert.equal(avgDelta(kpis), "−64");
  // ±10%: 1840 (84%) is off target, the other six are on.
  assert.equal(onTargetLabel(kpis), "6/7");
  assert.deepEqual(targetDots(days, "2026-12-13"), ["on", "on", "on", "on", "off", "on", "on"]);
});

test("a huge outlier day scales the plot; the target line sinks but stays visible", () => {
  const days = WEEK.map((d, i) => day(d, i === 0 ? 6000 : 2000));
  const v = chartView(days, "week", 2200, "2026-12-13");
  assert.ok((v.bars[0]?.ratio ?? 0) < 1);
  assert.ok(v.targetRatio !== null && v.targetRatio > 0.3 && v.targetRatio < 0.4);
});

test("avg delta: plus sign when over, 0 when exact", () => {
  assert.equal(avgDelta({ ...computeKpis([day("2026-12-07", 2240)], null) }), "+40");
  assert.equal(avgDelta({ ...computeKpis([day("2026-12-07", 2200)], null) }), "0");
});

test("month: no dots (bar instead), ticks on the 1st and every 5th day", () => {
  const days = Array.from({ length: 31 }, (_, i) => day(`2026-12-${String(i + 1).padStart(2, "0")}`, 2000));
  assert.equal(targetDots(days, "2026-12-31"), null);
  const ticks = chartView(days, "month", 2200, "2026-12-31").bars.map((b) => b.tick).filter(Boolean);
  assert.deepEqual(ticks, ["1", "5", "10", "15", "20", "25", "30"]);
  assert.equal(onTargetPct(computeKpis(days, null)), 100);
});

test("day + week ticks are weekday letters in any device timezone (pure date strings)", () => {
  assert.equal(barTick("2026-12-07", "week", 0), "M");
  assert.equal(barTick("2026-12-13", "day", 0), "S");
});

test("macro rows: target, no target, over target capped at 100%", () => {
  const rows = macroRows({ proteinG: 142, carbsG: 400, fatG: 66 }, { protein: 175, carbs: 350, fat: null });
  assert.deepEqual(rows, [
    { key: "protein", value: "142 / 175 g", pct: 81 },
    { key: "carbs", value: "400 / 350 g", pct: 100 },
    { key: "fat", value: "66 g", pct: 0 },
  ]);
});

test("grow key changes on a new window or when data first lands, not on refocus", () => {
  assert.equal(growKey("week", "2026-12-07", true), growKey("week", "2026-12-07", true));
  assert.notEqual(growKey("week", "2026-12-07", true), growKey("week", "2026-11-30", true));
  assert.notEqual(growKey("week", "2026-12-07", false), growKey("week", "2026-12-07", true));
  assert.notEqual(growKey("week", "2026-12-07", true), growKey("month", "2026-12-07", true));
});
