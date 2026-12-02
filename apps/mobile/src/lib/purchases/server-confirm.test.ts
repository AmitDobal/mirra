import assert from "node:assert/strict";
import { test } from "node:test";

import { confirmProWithServer } from "./server-confirm.ts";

const noSleep = async () => undefined;

test("server already Pro after sync → one read", async () => {
  let reads = 0;
  const s = await confirmProWithServer({ sync: async () => ({}), readStatus: async () => (reads++, "active"), sleep: noSleep });
  assert.equal(s, "active");
  assert.equal(reads, 1);
});

test("webhook delay: polls until the API says Pro", async () => {
  const seq = ["none", "none", "trial"];
  const s = await confirmProWithServer({ sync: async () => ({}), readStatus: async () => seq.shift() ?? "none", sleep: noSleep });
  assert.equal(s, "trial");
});

test("sync failure and offline reads never throw", async () => {
  const s = await confirmProWithServer({
    sync: async () => { throw new Error("429"); },
    readStatus: async () => { throw new Error("offline"); },
    sleep: noSleep,
  });
  assert.equal(s, null);
});

test("never Pro → last server status (client does not invent Pro)", async () => {
  const s = await confirmProWithServer({ sync: async () => ({}), readStatus: async () => "expired", sleep: noSleep, attempts: 2 });
  assert.equal(s, "expired");
});
