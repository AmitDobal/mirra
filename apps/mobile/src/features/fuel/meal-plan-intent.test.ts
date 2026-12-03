import assert from "node:assert/strict";
import { test } from "node:test";

import { BUILD_INTENT_TTL_MS, createBuildIntent } from "./meal-plan-intent.ts";

test("build intent: nothing asked → Fuel opening (tab, deep link, cold start) never builds", () => {
  const intent = createBuildIntent(() => 0);
  assert.equal(intent.take(), false);
  assert.equal(intent.take(), false);
});

test("build intent: one tap is taken once, so a second focus does not build again", () => {
  const intent = createBuildIntent(() => 0);
  intent.request();
  assert.equal(intent.take(), true);
  assert.equal(intent.take(), false);
});

test("build intent: a double tap is still one build", () => {
  const intent = createBuildIntent(() => 0);
  intent.request();
  intent.request();
  assert.equal(intent.take(), true);
  assert.equal(intent.take(), false);
});

test("build intent: a tap that never reached Fuel expires and is cleared", () => {
  let now = 1000;
  const intent = createBuildIntent(() => now);
  intent.request();
  now += BUILD_INTENT_TTL_MS;
  assert.equal(intent.take(), true, "still fresh at the limit");
  intent.request();
  now += BUILD_INTENT_TTL_MS + 1;
  assert.equal(intent.take(), false);
  now = 0;
  assert.equal(intent.take(), false, "the stale request was dropped, not kept");
});
