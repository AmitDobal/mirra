import assert from "node:assert/strict";
import { test } from "node:test";

import { countWords } from "@/content/onboarding-v3/budget";
import { CONFIDENCE, FIX, SCAN, WARNING } from "@/content/meal-snap";

import {
  confidenceLevel,
  dayPct,
  fixLine,
  isEmptyEstimate,
  microRows,
  SCAN_STEP_MS,
  scanStepAt,
  warningChip,
} from "./result-model";
import {
  FAILURES,
  failActions,
  SnapTimeoutError,
  toSnapFailure,
  withTimeout,
  type SnapFailKind,
} from "./snap-errors";
import { draftFromEstimate, toAnalysisFields, totalsOf, withGrams, withIngredient, withKcal } from "./snap-model";

/** Shape of `MirraApiError` without importing the API client (expo deps). */
const apiError = (status: number) => Object.assign(new Error(`HTTP ${status}`), { name: "MirraApiError", status });

const estimate = {
  name: "Rice bowl",
  kcal: 600,
  proteinG: 40,
  carbsG: 60,
  fatG: 20,
  confidence: 0.85,
  source: "openai" as const,
  sodiumMg: 900,
  fiberG: 6,
  sugarG: 8,
  warnings: ["Higher in sodium than a typical plate."],
  ingredients: [
    { name: "Chicken", grams: 150, kcal: 250, proteinG: 35, carbsG: 0, fatG: 8 },
    { name: "Rice", grams: 180, kcal: 230, proteinG: 5, carbsG: 48, fatG: 1 },
  ],
};
const draft = () => draftFromEstimate(estimate as never, "lunch");

test("scan walks 4 two-word statuses once, then holds on the last", () => {
  assert.equal(SCAN.statuses.length, 4);
  for (const s of SCAN.statuses) assert.equal(countWords(s), 2);
  assert.equal(scanStepAt(0), 0);
  assert.equal(scanStepAt(SCAN_STEP_MS), 1);
  assert.equal(scanStepAt(SCAN_STEP_MS * 3), 3);
  assert.equal(scanStepAt(60_000), 3, "slow API: stays on Adding up");
  assert.equal(scanStepAt(-5), 0);
});

test("confidence chip: Sure / Unsure / Guess, offline is always Guess", () => {
  assert.deepEqual(confidenceLevel({ confidence: 0.9, source: "openai" }), { label: CONFIDENCE.sure, dots: 3, guess: false });
  assert.equal(confidenceLevel({ confidence: 0.7, source: "anthropic" }).label, CONFIDENCE.unsure);
  assert.equal(confidenceLevel({ confidence: 0.4, source: "openai" }).label, CONFIDENCE.guess);
  assert.equal(confidenceLevel({ confidence: 0.95, source: "heuristic" }).label, CONFIDENCE.guess);
  assert.equal(confidenceLevel({ confidence: Number.NaN, source: "openai" }).label, CONFIDENCE.guess);
});

test("Fix sheet line: one line for guess / offline, none when sure", () => {
  const lines = { guess: FIX.guessLine, offline: FIX.offlineLine };
  assert.equal(fixLine({ confidence: 0.9, source: "openai" }, lines), null);
  assert.equal(fixLine({ confidence: 0.3, source: "openai" }, lines), FIX.guessLine);
  assert.equal(fixLine({ confidence: 0.3, source: "heuristic" }, lines), FIX.offlineLine);
  for (const l of Object.values(lines)) assert.ok(countWords(l) <= 8, l);
});

test("one warning chip: sodium beats sugar beats AI warnings beats plain micros", () => {
  const none = { fiberG: null, sugarG: null, sodiumMg: null };
  assert.equal(warningChip([], { ...none, sodiumMg: 900, sugarG: 40 }), WARNING.highSodium);
  assert.equal(warningChip([], { ...none, sugarG: 40 }), WARNING.highSugar);
  assert.equal(warningChip(["x"], none), WARNING.headsUp);
  assert.equal(warningChip([], { ...none, fiberG: 3 }), WARNING.nutrients);
  assert.equal(warningChip([], none), null, "nothing behind it: no chip");
  assert.deepEqual(
    microRows({ fiberG: 3, sugarG: null, sodiumMg: 900 }).map((r) => [r.label, r.flag]),
    [
      [WARNING.fiber, false],
      [WARNING.sodium, true],
    ],
  );
});

test("% of day ring: rounded, capped, hidden without a target", () => {
  assert.equal(dayPct(642, 2800), 23);
  assert.equal(dayPct(642, 0), null);
  assert.equal(dayPct(99_999, 100), 999);
  assert.equal(dayPct(-5, 2000), 0);
});

test("zero items detected: empty estimate fails, kcal-only estimate still shows a result", () => {
  assert.equal(isEmptyEstimate({ kcal: 0, ingredients: [] }), true);
  assert.equal(isEmptyEstimate({ kcal: 0 }), true);
  assert.equal(isEmptyEstimate({ kcal: 320, ingredients: [] }), false);
  assert.equal(isEmptyEstimate({ kcal: 0, ingredients: [{}] }), false);
});

test("failure mapping: credits, unreadable, timeout, network, generic", () => {
  assert.equal(toSnapFailure(apiError(402)).kind, "credits");
  assert.equal(toSnapFailure(apiError(429)).kind, "credits");
  // AMI-224: 403 pro_required → Pro copy, manual log only (never retry into the paywall).
  assert.equal(toSnapFailure(apiError(403)).kind, "pro");
  assert.equal(toSnapFailure(apiError(413)).kind, "unreadable");
  assert.equal(toSnapFailure(apiError(504)).kind, "timeout");
  assert.equal(toSnapFailure(apiError(500)).kind, "generic");
  assert.equal(toSnapFailure(new SnapTimeoutError()).kind, "timeout");
  assert.equal(toSnapFailure(new TypeError("Network request failed")).kind, "network");
  assert.equal(toSnapFailure("boom").kind, "generic");
});

test("fail copy: titles ≤5 words, bodies ≤8; credits / permission hide retry", () => {
  for (const f of Object.values(FAILURES)) {
    assert.ok(countWords(f.title) <= 5, f.title);
    assert.ok(countWords(f.body) <= 8, f.body);
  }
  assert.deepEqual(failActions("credits"), { retry: false, describe: false });
  assert.deepEqual(failActions("pro"), { retry: false, describe: false });
  assert.deepEqual(failActions("permission"), { retry: false, describe: true });
  for (const k of ["network", "unreadable", "timeout", "generic"] as SnapFailKind[]) {
    assert.deepEqual(failActions(k), { retry: true, describe: true });
  }
});

test("withTimeout rejects a hung scan and passes through fast ones", async () => {
  await assert.rejects(withTimeout(new Promise(() => undefined), 10), SnapTimeoutError);
  assert.equal(await withTimeout(Promise.resolve(7), 1000), 7);
  await assert.rejects(withTimeout(Promise.reject(apiError(402)), 1000), /HTTP 402/);
});

test("edit then save: gram change, removal and add flow into the saved payload", () => {
  const d0 = draft();
  assert.equal(totalsOf(d0).kcal, 600);
  const halfRice = withGrams(d0, { "ing-1": 90 });
  assert.equal(totalsOf(halfRice).kcal, 485);
  const noRice = withGrams(d0, { "ing-1": 0 });
  assert.equal(noRice.ingredients.length, 1);
  const plusOil = withIngredient(noRice, { name: "Olive oil", grams: 10, kcal: 90, proteinG: 0, carbsG: 0, fatG: 10 });
  const saved = toAnalysisFields(plusOil);
  assert.deepEqual(
    saved.ingredients?.map((i) => i.name),
    ["Chicken", "Olive oil"],
  );
  assert.equal(totalsOf(plusOil).kcal, 600 - 230 + 90);
  assert.equal(totalsOf(withKcal(d0, 300)).kcal, 300);
});
