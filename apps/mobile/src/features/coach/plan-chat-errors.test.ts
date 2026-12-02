import assert from "node:assert/strict";
import { test } from "node:test";

import { planChatCopy as l } from "../../content/plan-chat.ts";
import { countWords } from "../../content/onboarding-v3/budget.ts";
import { friendlyError, isLimit, retryable, staleReply } from "./plan-chat-errors.ts";

/** Same shape as `MirraApiError` (status + code on an Error). */
const api = (status: number, code = "", message = "") => Object.assign(new Error(message), { status, code });

test("credits exhausted (429): limit line, no retry, reloads usage", () => {
  assert.equal(friendlyError(api(429), l), l.error.limit);
  assert.equal(retryable(api(429)), false);
  assert.equal(isLimit(api(429)), true);
});

test("ambiguous request (400): asks for more, no retry pill", () => {
  assert.equal(friendlyError(api(400), l), l.error.vague);
  assert.equal(retryable(api(400)), false);
});

test("offline / AI timeout / 5xx: offline line with retry", () => {
  const timeout = new Error("Network request timed out");
  assert.equal(friendlyError(timeout, l), l.error.offline);
  assert.equal(retryable(timeout), true);
  assert.equal(retryable(api(503)), true);
  assert.equal(retryable("boom"), true);
  assert.equal(isLimit(timeout), false);
});

test("stale draft on apply: 409 plan changed, 410/404 expired (server message wins)", () => {
  assert.equal(staleReply(api(409), l), l.reply.planChanged);
  assert.equal(staleReply(api(400, "plan_changed"), l), l.reply.planChanged);
  assert.equal(staleReply(api(410), l), l.reply.draftGone);
  assert.equal(staleReply(api(404, "", "Preview gone."), l), "Preview gone.");
  assert.equal(staleReply(api(500), l), null);
  assert.equal(staleReply(new Error("x"), l), null);
});

test("error and reply copy stays ≤8 words (copy rule 4)", () => {
  for (const line of [...Object.values(l.error), ...Object.values(l.reply), l.quota.out]) {
    assert.ok(countWords(line) <= 8, line);
  }
});
