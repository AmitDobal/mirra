import assert from "node:assert/strict";
import { test } from "node:test";

import { createSingleFlight, purchaseFailureText } from "./paywall-flow.ts";

const fail = (code: string, message: string) => ({ ok: false as const, error: { code, message } });

test("cancelled purchase shows nothing", () => {
  assert.equal(purchaseFailureText(fail("cancelled", "User cancelled"), "fallback"), null);
});

test("pending (Ask to Buy), RC identity and network errors show the store message", () => {
  assert.equal(purchaseFailureText(fail("unknown", "The payment is pending."), "fallback"), "The payment is pending.");
  assert.equal(
    purchaseFailureText(fail("network", "Couldn't reach the App Store."), "fallback"),
    "Couldn't reach the App Store.",
  );
});

test("empty message falls back to copy", () => {
  assert.equal(purchaseFailureText(fail("product_unavailable", "  "), "fallback"), "fallback");
});

test("second tap while a purchase / slow server confirm runs is dropped", async () => {
  const states: boolean[] = [];
  const single = createSingleFlight((b) => states.push(b));
  let release!: () => void;
  let runs = 0;
  const first = single(
    () =>
      new Promise<void>((resolve) => {
        runs += 1;
        release = resolve;
      }),
  );
  assert.equal(await single(async () => void (runs += 1)), false);
  release();
  assert.equal(await first, true);
  assert.equal(runs, 1);
  assert.deepEqual(states, [true, false]);
  assert.equal(await single(async () => void (runs += 1)), true);
  assert.equal(runs, 2);
});

test("a throwing task still clears busy", async () => {
  const states: boolean[] = [];
  const single = createSingleFlight((b) => states.push(b));
  await assert.rejects(single(async () => Promise.reject(new Error("boom"))));
  assert.deepEqual(states, [true, false]);
  assert.equal(await single(async () => undefined), true);
});
