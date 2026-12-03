import assert from "node:assert/strict";
import { test } from "node:test";

import { planChatCopy as l } from "../../../content/plan-chat.ts";
import { TEACH_TITLE_MAX, VOLT_LINE_MAX_WORDS, clipWords, lastCoachIndex, quotaView, teachChips } from "./plan-chat-view.ts";

test("quota chip shows replies left; unknown or unlimited shows nothing", () => {
  assert.deepEqual(quotaView({ used: 2, limit: 5 }, l.quota), {
    chip: "3 left",
    chipLabel: "3 AI replies left today",
    out: false,
  });
  assert.deepEqual(quotaView(null, l.quota), { chip: null, chipLabel: null, out: false });
  assert.deepEqual(quotaView({ used: 0, limit: 0 }, l.quota), { chip: null, chipLabel: null, out: false });
});

test("credits exhausted: 0 left + out note; over-use never goes negative", () => {
  assert.deepEqual(quotaView({ used: 5, limit: 5 }, l.quota), {
    chip: "0 left",
    chipLabel: "0 AI replies left today",
    out: true,
  });
  assert.equal(quotaView({ used: 9, limit: 5 }, l.quota).chip, "0 left");
  assert.equal(quotaView({ used: 4, limit: 5 }, l.quota).chipLabel, "1 AI reply left today");
});

test("welcome is clipped to the Volt bubble cap; short text is untouched", () => {
  assert.equal(clipWords(l.welcome, VOLT_LINE_MAX_WORDS), "What do you need?");
  const long = Array.from({ length: 30 }, (_, i) => `w${i}`).join(" ");
  const clipped = clipWords(long, VOLT_LINE_MAX_WORDS);
  assert.equal(clipped.split(" ").length, VOLT_LINE_MAX_WORDS);
  assert.ok(clipped.endsWith("…"));
  assert.equal(clipWords("One, two, three.", 2), "One, two…");
});

test("Volt sits on the newest coach entry only (≤1 Volt per screen)", () => {
  assert.equal(lastCoachIndex([{ role: "coach" }, { role: "user" }, { role: "coach" }, { role: "user" }]), 2);
  assert.equal(lastCoachIndex([{ role: "user" }]), -1);
  assert.equal(lastCoachIndex([]), -1);
});

test("teaching chips: four, fixed order, the first one's text is fixed", () => {
  const chips = teachChips("Push day", l.teach);
  assert.deepEqual(chips.map((c) => c.id), ["plan", "meals", "swap", "workout"]);
  assert.deepEqual(chips.map((c) => c.label), ["Build a 3-day plan", "Make a meal plan", "Swap today's push day", "Make a workout"]);
});

test("teaching chips: rest day, no plan yet or a long title still read true", () => {
  for (const none of [null, undefined, "", "   "]) {
    assert.equal(teachChips(none, l.teach)[2]?.label, "Change this week");
  }
  const long = "x".repeat(TEACH_TITLE_MAX + 1);
  assert.equal(teachChips(long, l.teach)[2]?.label, "Swap today's workout");
  assert.equal(teachChips("x".repeat(TEACH_TITLE_MAX), l.teach)[2]?.label, `Swap today's ${"x".repeat(TEACH_TITLE_MAX)}`);
});
