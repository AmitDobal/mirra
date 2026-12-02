import assert from "node:assert/strict";
import { test } from "node:test";

import type { ComparePhoto } from "./compare-pair";
import {
  calendarDaysApart,
  chipDate,
  compareFacts,
  monthAnchors,
  nearestWeighIn,
  sessionsInRange,
  signedNumber,
  weightNumber,
  weightTile,
} from "./progress-model";

const at = (y: number, m: number, d: number, h = 9) => new Date(y, m - 1, d, h).getTime();
const photo = (id: string, takenAt: number | null): ComparePhoto => ({ id, label: id, uri: `file://${id}`, takenAt });
const w = (kg: number, ms: number) => ({ kg, loggedAt: ms });

test("no weigh-ins: no number, no delta, no sparkline", () => {
  assert.deepEqual(weightTile([], "kg"), { value: null, unit: "kg", delta: null, series: [] });
});

test("one weigh-in: number only, no delta, no sparkline", () => {
  const t = weightTile([w(79.44, at(2026, 12, 9))], "kg");
  assert.equal(t.value, "79.4");
  assert.equal(t.delta, null);
  assert.deepEqual(t.series, []);
});

test("weight tile: latest number, delta since first, series oldest first", () => {
  const t = weightTile([w(79.4, at(2026, 12, 9)), w(80.5, at(2026, 11, 20)), w(82, at(2026, 11, 4))], "kg");
  assert.equal(t.value, "79.4");
  assert.equal(t.delta, "−2.6");
  assert.deepEqual(t.series, [82, 80.5, 79.4]);
});

test("unit switch: lb shows whole pounds and converts the delta", () => {
  const entries = [w(79.4, at(2026, 12, 9)), w(82, at(2026, 11, 4))];
  const t = weightTile(entries, "lb");
  assert.equal(t.value, "175");
  assert.equal(t.delta, "−5.7");
  assert.equal(t.unit, "lb");
  assert.equal(weightNumber(80, "kg"), "80");
});

test("gaining weight shows a plus, no change shows 0", () => {
  assert.equal(signedNumber(1.24, "kg"), "+1.2");
  assert.equal(signedNumber(0.01, "kg"), "0");
  assert.equal(signedNumber(-2, "kg"), "−2");
});

test("chip date is device-local; unknown date uses the fallback", () => {
  assert.equal(chipDate(at(2026, 11, 4, 23), "Start"), "Nov 4");
  assert.equal(chipDate(null, "Start"), "Start");
  assert.equal(chipDate(Number.NaN, "Start"), "Start");
});

test("days apart counts calendar days, not 24 h blocks (late night vs early morning)", () => {
  assert.equal(calendarDaysApart(at(2026, 11, 4, 23), at(2026, 11, 5, 1)), 1);
  assert.equal(calendarDaysApart(at(2026, 11, 4, 1), at(2026, 11, 4, 23)), 0);
  assert.equal(calendarDaysApart(at(2026, 12, 9), at(2026, 11, 4)), 35);
  // Across a DST change (US: Nov 1 2026).
  assert.equal(calendarDaysApart(at(2026, 10, 31, 12), at(2026, 11, 2, 12)), 2);
});

test("nearest weigh-in stays inside the window", () => {
  const entries = [w(80, at(2026, 12, 1)), w(82, at(2026, 11, 1))];
  assert.equal(nearestWeighIn(entries, at(2026, 12, 3))?.kg, 80);
  assert.equal(nearestWeighIn(entries, at(2027, 2, 1)), null);
});

test("compare facts: days, weight delta, session range for two dated photos", () => {
  const entries = [w(79.4, at(2026, 12, 9)), w(82, at(2026, 11, 4))];
  const f = compareFacts(photo("a", at(2026, 11, 4)), photo("b", at(2026, 12, 9)), entries);
  assert.equal(f.days, 35);
  assert.equal(f.weightDeltaKg, -2.6);
  assert.deepEqual(f.range, { from: "2026-11-04", to: "2026-12-09" });
});

test("compare facts: one weigh-in → no weight chip", () => {
  const f = compareFacts(photo("a", at(2026, 11, 4)), photo("b", at(2026, 12, 9)), [w(80, at(2026, 12, 8))]);
  assert.equal(f.weightDeltaKg, null);
  assert.equal(f.days, 35);
});

test("compare facts: onboarding selfie (no date) → no days, delta from first weigh-in", () => {
  const entries = [w(79, at(2026, 12, 9)), w(80, at(2026, 11, 20)), w(82, at(2026, 11, 1))];
  const f = compareFacts(photo("mirror", null), photo("b", at(2026, 12, 9)), entries);
  assert.equal(f.days, null);
  assert.equal(f.range, null);
  assert.equal(f.weightDeltaKg, -3);
});

test("compare facts: no photos / one photo → nothing", () => {
  assert.deepEqual(compareFacts(null, null, []), { days: null, weightDeltaKg: null, range: null });
  assert.deepEqual(compareFacts(null, photo("b", at(2026, 12, 9)), []), { days: null, weightDeltaKg: null, range: null });
});

test("month anchors cover the range, cap long spans", () => {
  assert.deepEqual(monthAnchors("2026-11-04", "2026-12-09"), ["2026-11-01", "2026-12-01"]);
  assert.deepEqual(monthAnchors("2026-12-20", "2027-01-03"), ["2026-12-01", "2027-01-01"]);
  assert.deepEqual(monthAnchors("2026-12-09", "2026-12-09"), ["2026-12-01"]);
  assert.equal(monthAnchors("2026-01-01", "2026-12-01"), null);
});

test("sessions between counts only days inside the range", () => {
  const days = [
    { date: "2026-11-03", sessions: 1 },
    { date: "2026-11-04", sessions: 1 },
    { date: "2026-11-20", sessions: 2 },
    { date: "2026-12-09", sessions: 1 },
    { date: "2026-12-10", sessions: 1 },
  ];
  assert.equal(sessionsInRange(days, "2026-11-04", "2026-12-09"), 4);
  assert.equal(sessionsInRange([], "2026-11-04", "2026-12-09"), 0);
});
