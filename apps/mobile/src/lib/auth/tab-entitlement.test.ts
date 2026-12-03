import assert from "node:assert/strict";
import { test } from "node:test";

import {
  isEntitledStatus,
  resolveEffectiveEntitlementStatus,
  resolveTabGuard,
} from "./cold-start-route.ts";

test("effective status: Zustand none + cached active → entitled for tab guard", () => {
  const effective = resolveEffectiveEntitlementStatus("none", "active");
  assert.equal(effective, "active");
  assert.equal(
    resolveTabGuard({ hasSession: true, onboarded: true, entitled: isEntitledStatus(effective) }),
    null,
  );
});

test("effective status: Zustand none + cached trial → tabs allowed", () => {
  const effective = resolveEffectiveEntitlementStatus("none", "trial");
  assert.equal(effective, "trial");
  assert.equal(isEntitledStatus(effective), true);
});

test("effective status: Zustand none + unentitled cache stays none → free user, still in tabs (r6)", () => {
  const effective = resolveEffectiveEntitlementStatus("none", "none");
  assert.equal(effective, "none");
  assert.equal(isEntitledStatus(effective), false);
  assert.equal(
    resolveTabGuard({ hasSession: true, onboarded: true, entitled: isEntitledStatus(effective) }),
    null,
  );
  // Paywall not passed on this device yet: unhydrated → wait (AMI-177); hydrated → paywall once.
  assert.equal(
    resolveTabGuard({ hasSession: true, onboarded: false, entitled: isEntitledStatus(effective) }),
    "pending",
  );
  assert.equal(
    resolveTabGuard({
      hasSession: true,
      onboarded: false,
      entitled: isEntitledStatus(effective),
      hydratedDest: "/(onboarding)/paywall",
    }),
    "/(onboarding)/paywall",
  );
});

test("effective status: Zustand active wins over stale me none", () => {
  assert.equal(resolveEffectiveEntitlementStatus("active", "none"), "active");
});
