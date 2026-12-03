import assert from "node:assert/strict";
import { test } from "node:test";

import { GUIDE } from "../../content/guide.ts";

import {
  GUIDE_SEEN_KEY,
  GUIDE_SEEN_MAX,
  createGuideFlag,
  entryLocked,
  markGuideSeen,
  parseGuideSeen,
  phaseOnFocus,
  shouldShowGuide,
  softAskAllowed,
} from "./guide-flag.ts";

const memory = (initial: Record<string, string> = {}) => {
  const data = new Map(Object.entries(initial));
  return {
    data,
    get: async (k: string) => data.get(k) ?? null,
    set: async (k: string, v: string) => void data.set(k, v),
  };
};

test("guide flag: first run shows, second run does not (existing users see it once after the update)", async () => {
  const store = memory();
  const flag = createGuideFlag(store);
  assert.equal(await flag.due("u1"), true);
  await flag.markOpened("u1", 1000);
  assert.equal(await flag.due("u1"), false);
  // Next app run (new in-memory state, same storage).
  assert.equal(await createGuideFlag(store).due("u1"), false);
});

test("guide flag: per user id, so a second account on the same phone sees it once", async () => {
  const store = memory();
  const flag = createGuideFlag(store);
  await flag.markOpened("u1", 1000);
  assert.equal(await flag.due("u2"), true);
  await flag.markOpened("u2", 2000);
  assert.equal(await flag.due("u2"), false);
  assert.equal(await flag.due("u1"), false);
  assert.deepEqual(parseGuideSeen(store.data.get(GUIDE_SEEN_KEY) ?? null), { u1: 1000, u2: 2000 });
});

test("guide flag: written on open, so a kill with the sheet open never shows it twice", async () => {
  const store = memory();
  await createGuideFlag(store).markOpened("u1", 5);
  // No close ever ran; the next launch reads the stored mark.
  assert.equal(await createGuideFlag(store).due("u1"), false);
});

test("guide flag: no user, broken storage and bad JSON never crash or nag", async () => {
  const flag = createGuideFlag(memory());
  assert.equal(await flag.due(null), false);
  assert.equal(await flag.due(""), false);
  const broken = createGuideFlag({
    get: async () => {
      throw new Error("keychain");
    },
    set: async () => {
      throw new Error("keychain");
    },
  });
  assert.equal(await broken.due("u1"), false);
  await broken.markOpened("u1", 1); // must not throw
  assert.equal(await broken.due("u1"), false);
  assert.deepEqual(parseGuideSeen("not json"), {});
  assert.deepEqual(parseGuideSeen("[1]"), {});
  assert.deepEqual(parseGuideSeen('{"a":"x","b":2}'), { b: 2 });
  assert.equal(shouldShowGuide({}, undefined), false);
});

test("guide flag: write fails, same run still shows it only once", async () => {
  const flag = createGuideFlag({ get: async () => null, set: async () => Promise.reject(new Error("full")) });
  assert.equal(await flag.due("u1"), true);
  await flag.markOpened("u1", 1);
  assert.equal(await flag.due("u1"), false);
});

test("guide flag: keeps the newest accounts only", () => {
  let seen = {};
  for (let i = 0; i < GUIDE_SEEN_MAX + 5; i += 1) seen = markGuideSeen(seen, `u${i}`, i);
  assert.equal(Object.keys(seen).length, GUIDE_SEEN_MAX);
  assert.equal(shouldShowGuide(seen, `u${GUIDE_SEEN_MAX + 4}`), false);
  assert.equal(shouldShowGuide(seen, "u0"), true);
});

test("guide phases: the alerts soft-ask waits for the focus after the guide", () => {
  assert.equal(softAskAllowed("checking"), false);
  assert.equal(softAskAllowed("guide"), false);
  assert.equal(softAskAllowed("closed"), false);
  assert.equal(softAskAllowed("clear"), true);
  assert.equal(phaseOnFocus("closed"), "clear");
  assert.equal(phaseOnFocus("guide"), "guide");
  assert.equal(phaseOnFocus("checking"), "checking");
});

test("guide copy: four rows, lines of eight words or fewer, no period at the end", () => {
  assert.equal(GUIDE.rows.length, 4);
  for (const row of GUIDE.rows) {
    assert.ok(row.line.split(/\s+/).length <= 8, row.line);
    assert.ok(!row.line.endsWith("."), row.line);
  }
  assert.ok(!/unlock/i.test(JSON.stringify(GUIDE)));
});

test("Pro tag: only the AI entries, only for a free account", () => {
  assert.deepEqual(
    GUIDE.rows.map((r) => entryLocked(r.id, false)),
    [true, true, false, false],
  );
  for (const row of GUIDE.rows) assert.equal(entryLocked(row.id, true), false);
});
