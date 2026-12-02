import assert from "node:assert/strict";
import { test } from "node:test";

import { parseSeen, shouldPop } from "./seen-model.ts";

test("parseSeen: stored level or null for first visit / garbage", () => {
  assert.equal(parseSeen("7"), 7);
  assert.equal(parseSeen("0"), 0);
  assert.equal(parseSeen(null), null);
  assert.equal(parseSeen(""), null);
  assert.equal(parseSeen("abc"), null);
  assert.equal(parseSeen("-1"), null);
  assert.equal(parseSeen("2.5"), null);
});

test("shouldPop only on a climb since the last visit", () => {
  assert.equal(shouldPop(null, 3), false, "first visit never pops");
  assert.equal(shouldPop(3, 3), false);
  assert.equal(shouldPop(3, 4), true);
  assert.equal(shouldPop(4, 3), false, "a drop never pops");
  assert.equal(shouldPop(3, null), false, "unranked never pops");
  assert.equal(shouldPop(0, 1), true, "first rank earned after a visit pops");
});
