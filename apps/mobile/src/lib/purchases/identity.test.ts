import assert from "node:assert/strict";
import { test } from "node:test";

import { createIdentitySync } from "./identity.ts";

const fakePort = (failLogIn = false) => {
  const calls: string[] = [];
  const port = {
    logIn: async (id: string) => (calls.push(`in:${id}`), failLogIn ? { ok: false, error: { code: "network", message: "x" } } : { ok: true, value: { activeEntitlements: [] } }),
    logOut: async () => (calls.push("out"), { ok: true, value: { activeEntitlements: [] } }),
  };
  return { calls, port: () => port as never };
};

test("logIn once per user, logOut on sign-out", async () => {
  const f = fakePort();
  const id = createIdentitySync(f.port);
  assert.equal(await id.sync("u1"), true);
  assert.equal(await id.sync("u1"), true);
  assert.equal(await id.sync(null), true);
  assert.deepEqual(f.calls, ["in:u1", "out"]);
});

test("boot configure with the user id skips a redundant logIn", async () => {
  const f = fakePort();
  const id = createIdentitySync(f.port);
  id.markConfigured("u1");
  await id.sync("u1");
  assert.deepEqual(f.calls, []);
});

test("failed logIn (offline / not configured) is retried next time", async () => {
  const f = fakePort(true);
  const id = createIdentitySync(f.port);
  assert.equal(await id.sync("u1"), false);
  assert.equal(id.current(), null);
  await id.sync("u1");
  assert.deepEqual(f.calls, ["in:u1", "in:u1"]);
});

test("sign-in then sign-out race resolves in call order", async () => {
  const f = fakePort();
  const id = createIdentitySync(f.port);
  await Promise.all([id.sync("u1"), id.sync(null), id.sync("u2")]);
  assert.deepEqual(f.calls, ["in:u1", "out", "in:u2"]);
  assert.equal(id.current(), "u2");
});
