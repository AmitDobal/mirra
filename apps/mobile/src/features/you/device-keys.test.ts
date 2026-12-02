import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { clearDeviceKeys, SEEN_KEYS } from "./device-keys";

test("clears both AMI-207 seen keys", async () => {
  const deleted: string[] = [];
  await clearDeviceKeys(async (k) => void deleted.push(k));
  assert.deepEqual(deleted.sort(), ["mirra.rank_earned_seen", "mirra.strength_overall_seen"]);
});

test("one failing key never blocks the other (sign-out still finishes)", async () => {
  const deleted: string[] = [];
  const errors: string[] = [];
  await clearDeviceKeys(
    async (k) => {
      if (k === SEEN_KEYS[0]) throw new Error("keychain locked");
      deleted.push(k);
    },
    (k) => errors.push(k),
  );
  assert.deepEqual(deleted, [SEEN_KEYS[1]]);
  assert.deepEqual(errors, [SEEN_KEYS[0]]);
});

test("keys match the ones AMI-207 writes (no drift)", () => {
  const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");
  assert.ok(read("../strength/OverallCard.tsx").includes(`"${SEEN_KEYS[0]}"`));
  assert.ok(read("../rank/RankPath.tsx").includes(`"${SEEN_KEYS[1]}"`));
});

test("sign-out and delete both clear the keys", () => {
  const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");
  const wipe = read("./wipe-local-data.ts");
  assert.match(wipe, /clearUserDeviceKeys\(\),/);
  const actions = read("./use-you-actions.ts");
  assert.match(actions, /await clearUserDeviceKeys\(\);/);
  assert.match(actions, /resetUserStores\(\);/);
});
