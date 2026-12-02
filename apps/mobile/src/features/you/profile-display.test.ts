import assert from "node:assert/strict";
import { test } from "node:test";

import {
  connectedAccountLabels,
  displayName,
  displaySubtitle,
  initialsFrom,
  isAppleRelayEmail,
  showProBadge,
  subscriptionLabel,
} from "./profile-display";

const user = (name: string | null, email: string | null) => ({ id: "u1", name, email, image: null });
const RELAY = "x7k2qp9d4m@privaterelay.appleid.com";

test("Apple relay email never becomes a name or initials, but is still shown", () => {
  assert.equal(isAppleRelayEmail(RELAY), true);
  assert.equal(isAppleRelayEmail(" X@PrivateRelay.AppleID.com "), true);
  assert.equal(isAppleRelayEmail("alex@gmail.com"), false);
  assert.equal(displayName(user(null, RELAY), "Mirra athlete"), "Mirra athlete");
  assert.equal(initialsFrom(user(null, RELAY)), "");
  assert.equal(displaySubtitle(user(null, RELAY), "—"), RELAY);
  // Apple sends the name only on first sign-in; when present it wins.
  assert.equal(displayName(user("Alex Chen", RELAY), "x"), "Alex Chen");
  assert.equal(initialsFrom(user("Alex Chen", RELAY)), "AC");
});

test("missing name falls back to email local part, then the fallback", () => {
  assert.equal(displayName(user(null, "jane.doe@x.com"), "f"), "jane.doe");
  assert.equal(initialsFrom(user(null, "jane.doe@x.com")), "J");
  assert.equal(displayName(user("  ", null), "Mirra athlete"), "Mirra athlete");
  assert.equal(displayName(null, "Mirra athlete"), "Mirra athlete");
  assert.equal(initialsFrom(null), "");
  assert.equal(initialsFrom(user("cher", null)), "C");
});

test("plan states: free, pro, trial, grace, expired, unknown", () => {
  const ent = (status: "trial" | "active" | "expired" | "grace" | "none") => ({ status, expiresAt: null, productId: null });
  assert.equal(showProBadge(ent("active")), true);
  assert.equal(showProBadge(ent("trial")), true);
  assert.equal(showProBadge(ent("grace")), true);
  assert.equal(showProBadge(ent("expired")), false);
  assert.equal(showProBadge(ent("none")), false);
  assert.equal(showProBadge(null), false);
  assert.equal(subscriptionLabel(ent("expired")), "Pro · Expired");
  assert.equal(subscriptionLabel(null), "Checking…");
});

test("linked accounts: Apple + Google deduped", () => {
  assert.deepEqual(
    connectedAccountLabels([{ providerId: "apple" }, { providerId: "google" }, { providerId: "apple" }]),
    ["Apple", "Google"],
  );
  assert.deepEqual(connectedAccountLabels([]), []);
});
