import assert from "node:assert/strict";
import { test } from "node:test";

import { STING_TIMEOUT_MS, bootRoute, stingHoldMs, stingSettled } from "./boot-sting";
import {
  GEN_MIN_MS,
  HANDOFF_MS,
  STATUS_ROTATE_MS,
  dayChips,
  equipmentChipLabel,
  handoffDelay,
  keepMonotonic,
  phaseFrom,
  progressFor,
  statusIndex,
} from "./generating-progress";
import { WELCOME_SLOT, fitSlot } from "./slot-fit";

const gate = (over: Partial<Parameters<typeof stingSettled>[0]> = {}) => ({
  reducedMotion: false,
  stingEnded: false,
  elapsedMs: 0,
  ...over,
});

test("sting holds routing until the clip ends", () => {
  assert.equal(bootRoute("/(tabs)/today", gate({ elapsedMs: 900 })), null);
  assert.equal(bootRoute("/(tabs)/today", gate({ stingEnded: true, elapsedMs: 1850 })), "/(tabs)/today");
});

test("sting never holds routing past the timeout", () => {
  assert.equal(stingSettled(gate({ elapsedMs: STING_TIMEOUT_MS - 1 })), false);
  assert.equal(stingSettled(gate({ elapsedMs: STING_TIMEOUT_MS })), true);
  assert.equal(bootRoute("/(tabs)/today", gate({ elapsedMs: STING_TIMEOUT_MS })), "/(tabs)/today");
  assert.ok(STING_TIMEOUT_MS <= 2400);
});

test("reduced motion routes as soon as the funnel answers", () => {
  assert.equal(stingHoldMs(true), 0);
  assert.equal(stingHoldMs(false), STING_TIMEOUT_MS);
  assert.equal(bootRoute("/(tabs)/today", gate({ reducedMotion: true })), "/(tabs)/today");
});

test("cold-start decision always wins: no route until it resolves", () => {
  assert.equal(bootRoute(null, gate({ stingEnded: true, elapsedMs: 5000 })), null);
  assert.equal(bootRoute("/(onboarding)/paywall", gate({ stingEnded: true })), "/(onboarding)/paywall");
  assert.equal(bootRoute("/(onboarding)/week-reveal", gate({ stingEnded: true })), "/(onboarding)/week-reveal");
});

test("fresh user skips the /splash route after the boot sting (no double sting)", () => {
  assert.equal(bootRoute("/(onboarding)/splash", gate({ stingEnded: true })), "/(onboarding)/welcome");
});

test("job state picks the step; time only eases within it", () => {
  assert.equal(phaseFrom(null, false), "saving");
  assert.equal(phaseFrom("queued", false), "queued");
  assert.equal(phaseFrom("running", false), "running");
  assert.equal(phaseFrom("failed", true), "ready");
  assert.deepEqual(progressFor("ready", 0), { step: 4, percent: 100 });
  const early = progressFor("running", 0);
  const late = progressFor("running", 60_000);
  assert.equal(early.step, 3);
  assert.ok(late.percent > early.percent && late.percent <= 94);
  assert.ok(progressFor("saving", 60_000).percent <= progressFor("queued", 0).percent);
});

test("bar never moves backwards", () => {
  assert.deepEqual(keepMonotonic({ step: 3, percent: 70 }, { step: 2, percent: 30 }), { step: 3, percent: 70 });
});

test("status lines cycle on the S11 cadence", () => {
  assert.equal(statusIndex(0, 4), 0);
  assert.equal(statusIndex(STATUS_ROTATE_MS, 4), 1);
  assert.equal(statusIndex(STATUS_ROTATE_MS * 5, 4), 1);
  assert.equal(statusIndex(1000, 0), 0);
});

test("hand-off keeps the S11 minimum and always leaves room for the 100% fill", () => {
  assert.equal(handoffDelay(0), GEN_MIN_MS);
  assert.equal(handoffDelay(10_000), HANDOFF_MS);
  assert.equal(handoffDelay(GEN_MIN_MS - 100), HANDOFF_MS);
});

test("equipment chip reflects the user's kit", () => {
  const options = [
    { id: "full_gym" as const, label: "Full gym" },
    { id: "dumbbells" as const, label: "Dumbbells" },
    { id: "barbell" as const, label: "Barbell" },
    { id: "bands" as const, label: "Bands" },
  ];
  const copy = { joiner: " · ", more: (n: number) => `+${n}`, fallback: "Bodyweight" };
  assert.equal(equipmentChipLabel(["dumbbells", "full_gym"], options, copy), "Full gym · Dumbbells");
  assert.equal(equipmentChipLabel(["bands"], options, copy), "Bands");
  assert.equal(equipmentChipLabel(["bands", "barbell", "full_gym", "dumbbells"], options, copy), "Full gym · Dumbbells +2");
  assert.equal(equipmentChipLabel([], options, copy), "Bodyweight");
});

test("day chips follow the schedule answer", () => {
  const chips = dayChips([true, false, true, false, true, true, false], ["M", "T", "W", "T", "F", "S", "S"]);
  assert.deepEqual(
    chips.map((c) => c.lift),
    [true, false, true, false, true, true, false],
  );
});

test("motion slots keep their Stitch size when they fit and shrink to a floor", () => {
  assert.equal(fitSlot(900, 592, WELCOME_SLOT), 224);
  assert.equal(fitSlot(778, 592, WELCOME_SLOT), 186);
  assert.equal(fitSlot(647, 592, WELCOME_SLOT), 168);
});
