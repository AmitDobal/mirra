import assert from "node:assert/strict";
import { test } from "node:test";

import type { ColdStartDest } from "@/lib/auth/cold-start-route";

import { generatingStatus } from "../../../content/onboarding-v3/brand";
import { VOLT_SIZES, voltBodyFrame } from "../../volt/volt-geometry";
import {
  RETURNING_STING_MAX_MS,
  STING_LOAD_CAP_MS,
  STING_TIMEOUT_MS,
  bootRoute,
  isFirstRun,
  stingDeadlineMs,
  stingHoldMs,
  stingSettled,
  type StingGate,
} from "./boot-sting";
import {
  GEN_MIN_MS,
  HANDOFF_MS,
  handoffDelay,
  keepMonotonic,
  phaseFrom,
  progressFor,
  statusForPhase,
} from "./generating-progress";
import { HANDOFF_START, SPLASH_SLOT, clipEnded, fadeDone, splashLayout } from "./splash-handoff";

const gate = (over: Partial<StingGate> = {}): StingGate => ({
  reducedMotion: false,
  stingEnded: false,
  elapsedMs: 0,
  ...over,
});

/**
 * Simulated boot: the decision lands at `decisionMs`, the clip ends at `clipEndMs` (null:
 * never). Returns when `/` first routes, stepping a 10 ms clock like the gate re-renders.
 */
const routeAt = (dest: ColdStartDest, decisionMs: number, clipEndMs: number | null, reducedMotion = false) => {
  for (let t = 0; t <= 10_000; t += 10) {
    const g = gate({
      reducedMotion,
      stingEnded: clipEndMs !== null && t >= clipEndMs,
      elapsedMs: t,
    });
    const href = bootRoute(t >= decisionMs ? dest : null, g);
    if (href) return { t, href };
  }
  return null;
};

test("first run sees the full sting: routes on the clip's end", () => {
  assert.deepEqual(routeAt("/(onboarding)/splash", 300, 2200), { t: 2200, href: "/(onboarding)/welcome" });
  assert.equal(bootRoute("/(onboarding)/splash", gate({ elapsedMs: 900 })), null);
});

test("first run never waits past the 2.4 s timeout (clip stalled)", () => {
  assert.equal(stingSettled(gate({ elapsedMs: STING_TIMEOUT_MS - 1 })), false);
  assert.equal(stingSettled(gate({ elapsedMs: STING_TIMEOUT_MS })), true);
  assert.deepEqual(routeAt("/(onboarding)/splash", 300, null), { t: STING_TIMEOUT_MS, href: "/(onboarding)/welcome" });
  assert.ok(STING_TIMEOUT_MS <= 2400);
});

test("returning users route as soon as the decision is ready (sting holds ≤1.0 s)", () => {
  const returning: ColdStartDest[] = ["/(tabs)/today", "/(onboarding)/paywall", "/(onboarding)/week-reveal", "/(onboarding)/goal"];
  for (const dest of returning) {
    assert.equal(isFirstRun(dest), false, dest);
    for (const decisionMs of [0, 120, 450, 900]) {
      const r = routeAt(dest, decisionMs, 2200);
      assert.deepEqual(r, { t: decisionMs, href: dest }, `${dest} @ ${decisionMs}`);
      assert.ok(r!.t - decisionMs <= RETURNING_STING_MAX_MS);
    }
  }
  assert.ok(RETURNING_STING_MAX_MS <= 1000);
  // A slow decision is network time, not sting time: still routed the moment it lands.
  assert.deepEqual(routeAt("/(tabs)/today", 1800, 2200), { t: 1800, href: "/(tabs)/today" });
});

test("first-run timeout counts from the clip's first frame (load capped)", () => {
  assert.equal(stingDeadlineMs(false, null), STING_TIMEOUT_MS);
  // Decoder started 900 ms late: the 2.2 s clip still finishes before the deadline.
  assert.equal(stingDeadlineMs(false, 900), 900 + STING_TIMEOUT_MS);
  assert.ok(900 + 2200 < stingDeadlineMs(false, 900));
  assert.equal(stingDeadlineMs(false, 5000), STING_LOAD_CAP_MS + STING_TIMEOUT_MS);
  assert.ok(STING_LOAD_CAP_MS + STING_TIMEOUT_MS <= 3400);
  assert.equal(stingDeadlineMs(true, 900), 0);
});

test("reduced motion routes immediately for everyone", () => {
  assert.equal(stingHoldMs(true), 0);
  assert.equal(stingHoldMs(false), STING_TIMEOUT_MS);
  assert.deepEqual(routeAt("/(onboarding)/splash", 0, null, true), { t: 0, href: "/(onboarding)/welcome" });
  assert.deepEqual(routeAt("/(tabs)/today", 60, null, true), { t: 60, href: "/(tabs)/today" });
});

test("cold-start decision always wins: no route until it resolves", () => {
  assert.equal(bootRoute(null, gate({ stingEnded: true, elapsedMs: 5000 })), null);
  assert.equal(bootRoute(null, gate({ reducedMotion: true })), null);
});

test("fresh user skips the /splash route after the boot sting (no double sting)", () => {
  assert.equal(bootRoute("/(onboarding)/splash", gate({ stingEnded: true })), "/(onboarding)/welcome");
  assert.equal(isFirstRun("/(onboarding)/welcome"), true);
});

test("splash: live Volt body lands on the clip's last-frame body", () => {
  const window = { width: 390, height: 844 };
  const { slot, volt, wordmark } = splashLayout(window);
  const body = voltBodyFrame(VOLT_SIZES.lg);
  assert.equal(slot.width, SPLASH_SLOT);
  assert.equal(slot.width, 300);
  // Clip: body 288 px tall, base at 415 px, centred, 2.4 px/pt.
  const bodyTop = volt.top + body.top;
  const bodyBottom = bodyTop + body.height;
  assert.ok(Math.abs(bodyBottom - (slot.top + 415 / 2.4)) < 0.01);
  assert.ok(Math.abs(volt.left + body.left + body.width / 2 - window.width / 2) < 0.01);
  assert.ok(Math.abs(body.height - 120) < 0.01);
  // Stitch s01c: Volt's top at 287 pt of 844, MIRRA 28 pt under its shadow.
  assert.ok(Math.abs(bodyTop - 287) <= 0.5, `body top ${bodyTop}`);
  assert.ok(Math.abs(wordmark.top - (slot.top + 511 / 2.4)) < 0.01);
});

test("splash hand-off is one-way and token-guarded", () => {
  const live = clipEnded(HANDOFF_START, HANDOFF_START.token);
  assert.equal(live.phase, "live");
  // A late end / first-frame from the old token cannot restart or re-show the clip.
  assert.equal(clipEnded(live, HANDOFF_START.token), live);
  assert.equal(fadeDone(live, HANDOFF_START.token), live);
  const done = fadeDone(live, live.token);
  assert.equal(done.phase, "done");
  assert.equal(clipEnded(done, done.token), done);
  assert.equal(fadeDone(done, done.token), done);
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

test("status line follows the real job phase, goal-specific and ≤6 words", () => {
  assert.equal(statusForPhase("saving"), 0);
  assert.equal(statusForPhase("queued"), 1);
  assert.equal(statusForPhase("running"), 2);
  assert.equal(statusForPhase("ready"), 2);
  for (const [goal, lines] of Object.entries(generatingStatus)) {
    assert.equal(lines.length, 3, goal);
    for (const l of lines) assert.ok(l.trim().split(/\s+/).length <= 6, `${goal}: ${l}`);
  }
  assert.notEqual(generatingStatus.lose_fat[0], generatingStatus.build_muscle[0]);
});

test("hand-off keeps the S11 minimum and always leaves room for the 100% fill", () => {
  assert.equal(handoffDelay(0), GEN_MIN_MS);
  assert.equal(handoffDelay(10_000), HANDOFF_MS);
  assert.equal(handoffDelay(GEN_MIN_MS - 100), HANDOFF_MS);
});
