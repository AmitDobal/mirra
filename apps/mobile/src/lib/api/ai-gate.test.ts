import assert from "node:assert/strict";
import { test } from "node:test";

import {
  aiGateAction,
  isProRequired,
  mealPlanGenerateBody,
  mondayOf,
  PERSONALIZE_PENDING_TTL_MS,
  personalizeKey,
  shouldResumePersonalize,
} from "./ai-gate.ts";

const err = (status: number, code: string) => Object.assign(new Error(code), { status, code });

test("pro_required 403 is the paywall answer", () => {
  assert.equal(isProRequired(err(403, "pro_required")), true);
  assert.equal(isProRequired(err(403, "forbidden")), true);
});

test("other errors are not the paywall", () => {
  assert.equal(isProRequired(err(403, "account_suspended")), false);
  assert.equal(isProRequired(err(402, "ai_credits_exhausted")), false);
  assert.equal(isProRequired(err(429, "rate_limited")), false);
  assert.equal(isProRequired(new TypeError("Network request failed")), false);
  assert.equal(isProRequired(null), false);
});

test("free / expired / unknown local state → paywall", () => {
  for (const s of ["none", "expired", null, undefined]) {
    assert.equal(aiGateAction(err(403, "pro_required"), s), "paywall");
  }
});

test("webhook late: local Pro receipt but server says pro_required → activating (never free AI)", () => {
  for (const s of ["trial", "active", "grace"]) {
    assert.equal(aiGateAction(err(403, "pro_required"), s), "activating");
  }
});

test("non-paywall errors leave the caller's copy alone", () => {
  assert.equal(aiGateAction(err(500, "internal"), "active"), null);
  assert.equal(aiGateAction(err(409, "conflict"), "none"), null);
});

test("personalise key is stable per user + week", () => {
  assert.equal(personalizeKey("u1", "2026-11-30"), "personalize:u1:2026-11-30");
  assert.notEqual(personalizeKey("u1", "2026-11-30"), personalizeKey("u1", "2026-12-07"));
});

test("mondayOf: local week start", () => {
  assert.equal(mondayOf("2026-12-03"), "2026-11-30"); // Thursday
  assert.equal(mondayOf("2026-11-30"), "2026-11-30"); // Monday
  assert.equal(mondayOf("2026-12-06"), "2026-11-30"); // Sunday
});

test("resume personalise only while a purchase left it pending and the account is Pro", () => {
  const now = 1_000_000_000_000;
  assert.equal(shouldResumePersonalize({ pendingAt: null, entitlementStatus: "active", nowMs: now }), false);
  assert.equal(shouldResumePersonalize({ pendingAt: now - 1000, entitlementStatus: "none", nowMs: now }), false);
  assert.equal(shouldResumePersonalize({ pendingAt: now - 1000, entitlementStatus: "expired", nowMs: now }), false);
  assert.equal(shouldResumePersonalize({ pendingAt: now - 1000, entitlementStatus: "trial", nowMs: now }), true);
  assert.equal(
    shouldResumePersonalize({ pendingAt: now - PERSONALIZE_PENDING_TTL_MS - 1, entitlementStatus: "active", nowMs: now }),
    false,
  );
});

test("meal-plan body: no-AI rebuild sends ai:false with force (free account)", () => {
  assert.deepEqual(mealPlanGenerateBody("2026-12-03", true, false), { date: "2026-12-03", force: true, ai: false });
  assert.deepEqual(mealPlanGenerateBody("2026-12-03", true, true), { date: "2026-12-03", force: true, ai: true });
  assert.deepEqual(mealPlanGenerateBody("2026-12-03", true), { date: "2026-12-03", force: true, ai: true });
  assert.deepEqual(mealPlanGenerateBody("2026-12-03", false, false), { date: "2026-12-03" });
  assert.deepEqual(mealPlanGenerateBody("2026-12-03", false, true), { date: "2026-12-03", ai: true });
  assert.deepEqual(mealPlanGenerateBody("2026-12-03"), { date: "2026-12-03", ai: true });
});
