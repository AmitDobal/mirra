import assert from "node:assert/strict";
import { test } from "node:test";

import { CHECKIN, CHECKIN_OPTIONS, CHECKIN_RESULT } from "@/content/checkin";
import { countWords } from "@/content/onboarding-v3/budget";
import type { PlanWorkout } from "@/lib/api";

import { adjustedMinutes } from "./adjust-store";
import { buildDiff, buildNote, suggestMode, toApiStatus, type CheckInInputs } from "./checkin-logic";
import {
  adjustmentFor,
  fatigueBarPct,
  isAutoApplied,
  modeLabel,
  resultLine,
  signedPct,
  statusChips,
} from "./result-model";

const workout = (durationMin: number, sets = 12): PlanWorkout =>
  ({
    title: "Push Day",
    durationMin,
    exercises: [{ targetSets: sets }],
  }) as unknown as PlanWorkout;

const tired: CheckInInputs = { energy: 2, sleep: "ok", soreness: "some", areas: ["legs"] };
const fresh: CheckInInputs = { energy: 4, sleep: "great", soreness: "none", areas: [] };

test("options and icon captions stay ≤2 words; error copy ≤8 words", () => {
  for (const o of CHECKIN_OPTIONS) assert.ok(countWords(o) <= 2, o);
  assert.ok(countWords(CHECKIN.failed) <= 8);
  for (const line of Object.values(CHECKIN_RESULT.line)) assert.ok(countWords(line) <= 3, line);
});

test("Volt line follows the outcome", () => {
  assert.equal(resultLine("lighter", buildDiff(workout(45), "lighter")), "Lighter today.");
  assert.equal(resultLine("short", buildDiff(workout(45), "short")), "Shorter today.");
  assert.equal(resultLine("keep", buildDiff(workout(45), "keep")), "Plan stays.");
});

test("first-ever / deep-link check-in on a rest day: rest line, no auto chip, no overlay", () => {
  const diff = buildDiff(null, "lighter");
  assert.equal(diff, null);
  assert.equal(resultLine("keep", diff), "Rest day.");
  assert.equal(isAutoApplied("keep", "keep", diff), false);
  assert.equal(adjustmentFor("lighter", diff, "2026-12-03"), null);
});

test("short day already under 20 min: no fake change, line says the plan stays", () => {
  const diff = buildDiff(workout(15), "short");
  assert.equal(diff?.afterMin, 15);
  assert.equal(resultLine("short", diff), "Plan stays.");
  assert.equal(adjustmentFor("short", diff, "2026-12-03"), null);
  assert.equal(modeLabel("short", 15), "15 min");
});

test("auto-apply chip only for the app's own pick that changes the session", () => {
  const diff = buildDiff(workout(45), "lighter");
  assert.equal(isAutoApplied("lighter", "lighter", diff), true);
  assert.equal(isAutoApplied("short", "lighter", buildDiff(workout(45), "short")), false);
  assert.equal(isAutoApplied("keep", "keep", buildDiff(workout(45), "keep")), false);
});

test("each option maps to a Today overlay (keep clears it)", () => {
  const date = "2026-12-03";
  const lighter = adjustmentFor("lighter", buildDiff(workout(45), "lighter"), date);
  assert.deepEqual(lighter, { date, mode: "lighter", beforeMin: 45, afterMin: 30 });
  const short = adjustmentFor("short", buildDiff(workout(45), "short"), date);
  assert.equal(short?.afterMin, 20);
  assert.equal(adjustmentFor("keep", buildDiff(workout(45), "keep"), date), null);
  assert.equal(adjustedMinutes(lighter, date, 45), 30);
});

test("late night: a pick after midnight still adjusts the checked-in day only", () => {
  const checkedIn = "2026-12-03";
  const adj = adjustmentFor("short", buildDiff(workout(45), "short"), checkedIn);
  assert.equal(adj?.date, checkedIn);
  // Next day's Today ignores yesterday's overlay.
  assert.equal(adjustedMinutes(adj, "2026-12-04", 50), 50);
});

test("status chips: number, ≤2 words, areas spoken when more than one", () => {
  const one = statusChips(tired);
  assert.deepEqual(
    one.map((c) => c.text),
    ["2/5", "OK", "Legs sore"],
  );
  assert.equal(statusChips(fresh)[2]?.text, "Fresh");
  const many = statusChips({ energy: 3, sleep: "poor", soreness: "very", areas: ["legs", "back"] });
  assert.equal(many[2]?.text, "Very sore");
  assert.match(many[2]?.a11y ?? "", /Legs, Back/);
  // Areas left over from an earlier pick do not show when soreness is None.
  assert.equal(statusChips({ ...fresh, areas: ["back"] })[2]?.text, "Fresh");
  for (const c of many) assert.ok(countWords(c.text) <= 2);
});

test("fatigue shows a true minus and a bar sized to the change", () => {
  assert.equal(signedPct(-18), "−18%");
  assert.equal(signedPct(0), "0%");
  assert.equal(signedPct(5), "+5%");
  assert.equal(fatigueBarPct(-24), 24);
  assert.equal(fatigueBarPct(-240), 100);
});

test("suggestion + API status + stored note stay as before (S20b, AMI-139)", () => {
  assert.equal(suggestMode(tired), "lighter");
  assert.equal(suggestMode(fresh), "keep");
  assert.equal(suggestMode({ ...fresh, sleep: "poor" }), "short");
  assert.equal(toApiStatus({ ...fresh, soreness: "very" }), "soreness");
  assert.equal(toApiStatus({ ...fresh, sleep: "poor" }), "low_sleep");
  assert.equal(toApiStatus(tired), "partial");
  assert.equal(toApiStatus(fresh), "done");
  assert.equal(
    buildNote(tired, " sore calves ", true),
    "Energy 2/5 · Sleep Ok · Soreness Some (Legs) · Note: sore calves · Photo attached",
  );
});
