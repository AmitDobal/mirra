import assert from "node:assert/strict";
import { test } from "node:test";

import { planChatCopy as l } from "../../../content/plan-chat.ts";
import { clipWords, lastCoachIndex, quotaView } from "./plan-chat-view.ts";

/** `VOLT_BUBBLE_MAX_WORDS` (VoltBubble.tsx imports RN, so the number is mirrored here). */
const VOLT_BUBBLE_MAX_WORDS = 15;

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
  assert.equal(clipWords(l.welcome, VOLT_BUBBLE_MAX_WORDS), "What should I change?");
  const long = Array.from({ length: 30 }, (_, i) => `w${i}`).join(" ");
  const clipped = clipWords(long, VOLT_BUBBLE_MAX_WORDS);
  assert.equal(clipped.split(" ").length, VOLT_BUBBLE_MAX_WORDS);
  assert.ok(clipped.endsWith("…"));
  assert.equal(clipWords("One, two, three.", 2), "One, two…");
});

test("Volt sits on the newest coach entry only (≤1 Volt per screen)", () => {
  assert.equal(lastCoachIndex([{ role: "coach" }, { role: "user" }, { role: "coach" }, { role: "user" }]), 2);
  assert.equal(lastCoachIndex([{ role: "user" }]), -1);
  assert.equal(lastCoachIndex([]), -1);
});
