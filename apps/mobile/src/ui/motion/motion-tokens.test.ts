import assert from "node:assert/strict";
import { test } from "node:test";

import { DUR, ENTER, fillFraction, staggerDelay, staggerTotal, voltHop } from "./motion-tokens";

test("staggerDelay: reduced motion and bad indexes render in the end state", () => {
  assert.equal(staggerDelay(0, true), null);
  assert.equal(staggerDelay(-1, false), null);
  assert.equal(staggerDelay(Number.NaN, false), null);
});

test("staggerDelay: steps by 50 ms and caps at the sixth item", () => {
  assert.equal(staggerDelay(0, false), 0);
  assert.equal(staggerDelay(2, false), 2 * ENTER.staggerMs);
  assert.equal(staggerDelay(5, false), 5 * ENTER.staggerMs);
  assert.equal(staggerDelay(40, false), 5 * ENTER.staggerMs);
});

test("staggerTotal: a full group settles inside 600 ms", () => {
  assert.equal(staggerTotal(0), 0);
  assert.equal(staggerTotal(1), DUR.enter);
  assert.ok(staggerTotal(100) <= DUR.long);
});

test("fillFraction: clamps 0..1, zero and bad targets give 0", () => {
  assert.equal(fillFraction(50, 100), 0.5);
  assert.equal(fillFraction(250, 100), 1);
  assert.equal(fillFraction(-5, 100), 0);
  assert.equal(fillFraction(10, 0), 0);
  assert.equal(fillFraction(Number.NaN, 100), 0);
  assert.equal(fillFraction(10, Number.POSITIVE_INFINITY), 0);
});

test("voltHop: scales with size, never negative", () => {
  assert.equal(voltHop(100), 8);
  assert.equal(voltHop(200), 16);
  assert.equal(voltHop(0), 0);
  assert.equal(voltHop(Number.NaN), 0);
});
