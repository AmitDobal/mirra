import assert from "node:assert/strict";
import { test } from "node:test";

import {
  isEntitledStatus,
  resolveColdStartRoute,
  resolveEffectiveEntitlementStatus,
  resolveTabGuard,
} from "./cold-start-route.ts";

const base = {
  hasSession: true,
  serverOnboarded: true as boolean | null,
  localCompleted: false,
  planGenerated: false,
  entitled: false,
};

test("A: guest with plan resumes week-reveal; after auth + reveal → paywall", () => {
  assert.equal(
    resolveColdStartRoute({ ...base, hasSession: false, serverOnboarded: null, planGenerated: true }),
    "/(onboarding)/week-reveal",
  );
  assert.equal(
    resolveColdStartRoute({
      ...base, serverOnboarded: false, planGenerated: true, revealSeen: true, afterSignIn: true,
    }),
    "/(onboarding)/paywall",
  );
});

test("B: new Google user via welcome → onboarding start, never tabs", () => {
  assert.equal(
    resolveColdStartRoute({ ...base, serverOnboarded: false, afterSignIn: true }),
    "/(onboarding)/goal",
  );
});

test("welcome signin intent (afterSignIn, no plan): goal; never splash/tabs", () => {
  assert.equal(
    resolveColdStartRoute({
      ...base,
      serverOnboarded: false,
      planGenerated: false,
      afterSignIn: true,
    }),
    "/(onboarding)/goal",
  );
  assert.notEqual(
    resolveColdStartRoute({
      ...base,
      serverOnboarded: false,
      afterSignIn: true,
    }),
    "/(tabs)/today",
  );
});

test("mid-onboarding Google return without plan: stay on welcome path until quiz", () => {
  // Session exists, server not onboarded, no plan yet → welcome (cold) or goal (fresh sign-in).
  assert.equal(
    resolveColdStartRoute({ ...base, serverOnboarded: false }),
    "/(onboarding)/welcome",
  );
  assert.equal(
    resolveColdStartRoute({
      ...base,
      serverOnboarded: false,
      afterSignIn: true,
    }),
    "/(onboarding)/goal",
  );
});

test("C/F: returning onboarded + entitled → today", () => {
  assert.equal(resolveColdStartRoute({ ...base, entitled: true, afterSignIn: true }), "/(tabs)/today");
  assert.equal(resolveColdStartRoute({ ...base, entitled: true }), "/(tabs)/today");
});

test("D: returning onboarded, not entitled → paywall once, then Today as free (r6)", () => {
  assert.equal(resolveColdStartRoute({ ...base, afterSignIn: true }), "/(onboarding)/paywall");
  assert.equal(resolveColdStartRoute({ ...base, localCompleted: true }), "/(tabs)/today");
});

test("E: session, not onboarded → resume quiz (welcome), skip auth", () => {
  assert.equal(
    resolveColdStartRoute({ ...base, serverOnboarded: false }),
    "/(onboarding)/welcome",
  );
});

test("G: session + plan generated, funnel not complete → week-reveal", () => {
  assert.equal(
    resolveColdStartRoute({ ...base, planGenerated: true }),
    "/(onboarding)/week-reveal",
  );
  assert.equal(
    resolveColdStartRoute({ ...base, serverOnboarded: false, planGenerated: true }),
    "/(onboarding)/week-reveal",
  );
});

test("mid-funnel Google: planGenerated resumes reveal; revealSeen → paywall once", () => {
  assert.equal(
    resolveColdStartRoute({
      ...base, serverOnboarded: false, planGenerated: true, afterSignIn: true,
    }),
    "/(onboarding)/week-reveal",
  );
  assert.equal(
    resolveColdStartRoute({
      ...base,
      serverOnboarded: false,
      planGenerated: true,
      revealSeen: true,
      afterSignIn: true,
    }),
    "/(onboarding)/paywall",
  );
});

test("offline (me unknown): local completed + entitled cache → today; else gate", () => {
  assert.equal(
    resolveColdStartRoute({ ...base, serverOnboarded: null, localCompleted: true, entitled: true }),
    "/(tabs)/today",
  );
  // r6: the paywall was already closed on this device → free user lands on Today.
  assert.equal(
    resolveColdStartRoute({ ...base, serverOnboarded: null, localCompleted: true }),
    "/(tabs)/today",
  );
  assert.equal(
    resolveColdStartRoute({ ...base, serverOnboarded: null }),
    "/(onboarding)/welcome",
  );
});

test("I: after delete (wiped, no session) → splash", () => {
  assert.equal(
    resolveColdStartRoute({ ...base, hasSession: false, serverOnboarded: null }),
    "/(onboarding)/splash",
  );
});

test("H + tab guard: blocks without session / onboarding / entitlement", () => {
  assert.equal(resolveTabGuard({ hasSession: false, onboarded: true, entitled: true }), "/(onboarding)/splash");
  const g = { hasSession: true };
  assert.equal(
    resolveTabGuard({ ...g, onboarded: false, entitled: true, hydratedDest: "/(onboarding)/welcome" }),
    "/(onboarding)/welcome",
  );
  // r6: a free user who passed the paywall on this device stays in the tabs.
  assert.equal(
    resolveTabGuard({ ...g, onboarded: true, entitled: false, hydratedDest: "/(onboarding)/paywall" }),
    null,
  );
  // Not passed yet on this device (flag unset) and the funnel says paywall → paywall once.
  assert.equal(
    resolveTabGuard({ ...g, onboarded: false, entitled: false, hydratedDest: "/(onboarding)/paywall" }),
    "/(onboarding)/paywall",
  );
  assert.equal(resolveTabGuard({ ...g, onboarded: true, entitled: true }), null);
  assert.equal(
    resolveTabGuard({ ...g, onboarded: true, entitled: false, devPaywallSkip: true }),
    null,
  );
});

test("AMI-177: cold deep link never redirects before hydration", () => {
  // Unhydrated onboarding flag (index.tsx skipped) → wait, never Welcome.
  assert.equal(resolveTabGuard({ hasSession: true, onboarded: false, entitled: true }), "pending");
  assert.equal(resolveTabGuard({ hasSession: true, onboarded: false, entitled: false }), "pending");
  // r6: onboarded on this device is enough; no wait and no paywall for a free user.
  assert.equal(resolveTabGuard({ hasSession: true, onboarded: true, entitled: false }), null);
});

test("AMI-177: hydrated onboarded + paid user lands in tabs, not onboarding", () => {
  const dest = resolveColdStartRoute({ ...base, serverOnboarded: true, entitled: true });
  assert.equal(dest, "/(tabs)/today");
  assert.equal(
    resolveTabGuard({ hasSession: true, onboarded: false, entitled: true, hydratedDest: dest }),
    null,
  );
  // Entitlement lapsed after hydration → stays in the tabs as a free user (r6), never onboarding.
  assert.equal(
    resolveTabGuard({ hasSession: true, onboarded: true, entitled: false, hydratedDest: dest }),
    null,
  );
  // Offline (server unknown) but SQLite says onboarded → Today, never Welcome.
  assert.equal(
    resolveColdStartRoute({ ...base, serverOnboarded: null, localCompleted: true, entitled: true }),
    "/(tabs)/today",
  );
});

test("trial counts as entitled", () => {
  assert.equal(isEntitledStatus("trial"), true);
  assert.equal(isEntitledStatus("active"), true);
  assert.equal(isEntitledStatus("grace"), true);
  assert.equal(isEntitledStatus("expired"), false);
  assert.equal(isEntitledStatus("none"), false);
  assert.equal(isEntitledStatus(undefined), false);
});

test("AMI-160: effective entitlement prefers me cache when Zustand is none", () => {
  assert.equal(resolveEffectiveEntitlementStatus("none", "active"), "active");
  assert.equal(resolveEffectiveEntitlementStatus("none", "trial"), "trial");
  assert.equal(resolveEffectiveEntitlementStatus("active", "none"), "active");
});

test("r6 free in tabs: paywall once per device, then Today for every entitlement state", () => {
  // New device, server onboarded, never paid: reveal seen or fresh sign-in → paywall once.
  assert.equal(resolveColdStartRoute({ ...base, revealSeen: true }), "/(onboarding)/paywall");
  assert.equal(resolveColdStartRoute({ ...base, afterSignIn: true }), "/(onboarding)/paywall");
  assert.equal(resolveColdStartRoute({ ...base }), "/(onboarding)/paywall");
  // Paywall closed (X) → local flag → Today on every later cold start: free, expired, offline.
  for (const serverOnboarded of [true, false, null]) {
    assert.equal(resolveColdStartRoute({ ...base, serverOnboarded, localCompleted: true }), "/(tabs)/today");
  }
  // Still never tabs without a session or before onboarding.
  assert.equal(
    resolveColdStartRoute({ ...base, hasSession: false, localCompleted: true }),
    "/(onboarding)/splash",
  );
  assert.equal(resolveColdStartRoute({ ...base, serverOnboarded: false }), "/(onboarding)/welcome");
});
