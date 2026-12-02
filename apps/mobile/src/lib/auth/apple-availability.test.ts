import assert from "node:assert/strict";
import { test } from "node:test";

import { appleNameFrom, isAppleCancel, shouldOfferApple } from "./apple-availability.ts";

const on = { os: "ios", isExpoGo: false, nativeAvailable: true, serverEnabled: true } as const;

test("iOS dev/store build + native + server → Apple shown", () => {
  assert.equal(shouldOfferApple(on), true);
});

test("Apple not configured on the API → hidden (Google unchanged)", () => {
  assert.equal(shouldOfferApple({ ...on, serverEnabled: false }), false);
});

test("Expo Go → hidden (token aud host.exp.Exponent is rejected server-side)", () => {
  assert.equal(shouldOfferApple({ ...on, isExpoGo: true }), false);
});

test("old binary without the native module (OTA) → hidden", () => {
  assert.equal(shouldOfferApple({ ...on, nativeAvailable: false }), false);
});

test("Android / web → hidden", () => {
  assert.equal(shouldOfferApple({ ...on, os: "android" }), false);
  assert.equal(shouldOfferApple({ ...on, os: "web" }), false);
});

test("cancel code is recognised; other errors are not", () => {
  assert.equal(isAppleCancel({ code: "ERR_REQUEST_CANCELED" }), true);
  assert.equal(isAppleCancel({ code: "ERR_REQUEST_FAILED" }), false);
  assert.equal(isAppleCancel(new Error("x")), false);
  assert.equal(isAppleCancel(null), false);
});

test("name only on first sign-in; blank second sign-in sends nothing", () => {
  assert.deepEqual(appleNameFrom({ givenName: " Jane ", familyName: "Doe" }), { firstName: "Jane", lastName: "Doe" });
  assert.deepEqual(appleNameFrom({ givenName: "Jane", familyName: null }), { firstName: "Jane", lastName: undefined });
  assert.equal(appleNameFrom({ givenName: null, familyName: null }), undefined);
  assert.equal(appleNameFrom(null), undefined);
});
