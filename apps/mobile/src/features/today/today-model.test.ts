import assert from "node:assert/strict";
import { test } from "node:test";

import { loadText, railCardWidth, repsText, setsLine, streakRow } from "./today-model";

test("repsText: ranges become words, other values pass through", () => {
  assert.equal(repsText("8-12"), "8 to 12");
  assert.equal(repsText("8–12"), "8 to 12");
  assert.equal(repsText(" 10 "), "10");
  assert.equal(repsText("30s"), "30s");
  assert.equal(repsText(null), "");
});

test("setsLine: no gym shorthand, singular set, bad numbers", () => {
  assert.equal(setsLine(3, "8–12"), "3 sets of 8 to 12");
  assert.equal(setsLine(1, "10"), "1 set of 10");
  assert.equal(setsLine(4, ""), "4 sets");
  assert.equal(setsLine(0, "8-12"), "8 to 12 reps");
  assert.equal(setsLine(Number.NaN, null), "");
  assert.ok(!setsLine(3, "8–12").includes("×"));
});

test("loadText: one format, nothing for a missing load", () => {
  assert.equal(loadText(20), "20 kg");
  assert.equal(loadText(22.5), "22.5 kg");
  assert.equal(loadText(0), null);
  assert.equal(loadText(null), null);
  assert.equal(loadText(Number.NaN), null);
});

test("streakRow: never a lone zero; at risk says what to do", () => {
  assert.equal(streakRow(null, null), null);
  assert.deepEqual(streakRow({ current: 0, fire: "cold" }, "Spark 0/7"), {
    title: "Start your streak",
    sub: "Train or check in today",
    lit: false,
  });
  assert.equal(streakRow({ current: 4, fire: "at_risk" }, null)?.sub, "Check in today to keep it");
  assert.deepEqual(streakRow({ current: 4, fire: "lit" }, "Spark"), { title: "4 day streak", sub: "Rank: Spark", lit: true });
  assert.equal(streakRow({ current: 1, fire: "lit" }, null)?.sub, "Kept today");
  // A stale count with a cold fire must not read as a live streak.
  assert.equal(streakRow({ current: 9, fire: "cold" }, null)?.title, "Start your streak");
});

test("railCardWidth: two cards and part of a third on every phone", () => {
  for (const w of [320, 375, 402, 430]) {
    const card = railCardWidth(w);
    const visible = (w - 20 - 2 * (card + 12)) / card;
    assert.ok(visible >= 0.35 && visible <= 0.5, `${w}: third card shows ${visible}`);
  }
  assert.equal(railCardWidth(Number.NaN), railCardWidth(375));
});
