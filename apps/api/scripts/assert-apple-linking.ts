/**
 * AMI-217 offline: Better Auth native Apple sign-in end to end on the memory
 * adapter with the REAL provider config (buildSocialProviders + accountOptions)
 * and a local JWKS. Proves create / return / link / relay / re-sign-up.
 *   npm run test:apple -w @mirra/api
 */
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { bearer } from "better-auth/plugins";

import { accountOptions, buildSocialProviders } from "../src/lib/auth-providers";
import { appleClaims, BUNDLE_ID, createAppleFixture, SERVICES_ID } from "./lib/apple-fixture";

type Row = Record<string, unknown>;
type MemDb = { user: Row[]; account: Row[]; session: Row[]; verification: Row[] };

let failures = 0;
const check = (ok: boolean, label: string) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
  if (!ok) failures += 1;
};

const env = {
  GOOGLE_CLIENT_ID: "g-id",
  GOOGLE_CLIENT_SECRET: "g-secret",
  APPLE_CLIENT_ID: SERVICES_ID,
  APPLE_TEAM_ID: "TEAM123",
  APPLE_KEY_ID: "KEY123",
  APPLE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\nunused-in-this-test\n-----END PRIVATE KEY-----",
  APPLE_APP_BUNDLE_ID: BUNDLE_ID,
};

const makeAuth = (db: MemDb, jwks: Parameters<typeof buildSocialProviders>[1], appleOn = true) =>
  betterAuth({
    baseURL: "http://127.0.0.1:8787",
    secret: "test-secret-test-secret-test-secret",
    database: memoryAdapter(db),
    socialProviders: buildSocialProviders(appleOn ? env : { ...env, APPLE_TEAM_ID: "" }, jwks),
    account: accountOptions,
    rateLimit: { enabled: false },
    plugins: [bearer()],
    logger: { disabled: true },
  });

const run = async () => {
  const fx = await createAppleFixture();
  const db: MemDb = { user: [], account: [], session: [], verification: [] };
  const auth = makeAuth(db, { appleJwks: fx.jwks });

  const signIn = async (sub: string, email: string, user?: { firstName?: string; lastName?: string }, opts: { aud?: string; nonce?: string } = {}) => {
    const token = await fx.sign(await appleClaims(sub, email, "n-1"), { aud: opts.aud });
    return auth.api.signInSocial({
      body: {
        provider: "apple",
        idToken: { token, nonce: opts.nonce ?? "n-1", ...(user ? { user: { name: user } } : {}) },
      },
    });
  };
  const userIdOf = (res: unknown): string | undefined => (res as { user?: { id?: string } }).user?.id;
  const rejects = async (p: Promise<unknown>) => p.then(() => false, () => true);

  // 1. New Apple user, name sent only on first sign-in.
  const first = await signIn("001.jane", "jane@example.com", { firstName: "Jane", lastName: "Doe" });
  const janeId = userIdOf(first);
  const jane = db.user.find((u) => u.id === janeId);
  check(Boolean(janeId) && Boolean((first as { token?: string }).token), "new Apple user → session token + user id");
  check(jane?.name === "Jane Doe" && jane?.emailVerified === true, "first sign-in stores name + verified email");
  check(db.account.some((a) => a.providerId === "apple" && a.accountId === "001.jane" && a.userId === janeId), "accounts row: providerId apple, accountId = sub");

  // 2. Returning Apple user: Apple omits the name → keep the stored one.
  const again = await signIn("001.jane", "jane@example.com");
  check(userIdOf(again) === janeId && db.user.length === 1, "returning Apple user → same user, no duplicate");
  check(db.user.find((u) => u.id === janeId)?.name === "Jane Doe", "missing name on second login keeps first name");

  // 3. Existing Google user, same email via Apple → linked, one user.
  db.user.push({ id: "g-user", email: "sam@gmail.com", emailVerified: true, name: "Sam G", createdAt: new Date(), updatedAt: new Date() });
  db.account.push({ id: "g-acc", userId: "g-user", providerId: "google", accountId: "google-sub-1", createdAt: new Date(), updatedAt: new Date() });
  const linked = await signIn("001.sam", "sam@gmail.com");
  check(userIdOf(linked) === "g-user", "same email Google + Apple → signs into the Google user");
  check(db.user.filter((u) => u.email === "sam@gmail.com").length === 1 && db.account.filter((a) => a.userId === "g-user").length === 2, "one user, two account rows (google + apple)");
  check(db.user.find((u) => u.id === "g-user")?.name === "Sam G", "link keeps the Google name");

  // 4. Private relay email → its own user (Apple hides the real address).
  const relay = await signIn("001.hidden", "x7k2@privaterelay.appleid.com", { firstName: "Hidden" });
  const relayUser = db.user.find((u) => u.id === userIdOf(relay));
  check(relayUser?.email === "x7k2@privaterelay.appleid.com" && relayUser?.name === "Hidden", "relay email stored as-is on a new user");

  // 5. Bad tokens never create users.
  const before = db.user.length;
  check(await rejects(signIn("001.evil", "evil@example.com", undefined, { aud: "host.exp.Exponent" })), "wrong audience (Expo Go) → rejected");
  check(await rejects(signIn("001.evil", "evil@example.com", undefined, { nonce: "replayed" })), "bad nonce → rejected");
  const expiredToken = await fx.sign(await appleClaims("001.evil", "evil@example.com", "n-1"), { iatSec: Math.floor(Date.now() / 1000) - 900, expSec: Math.floor(Date.now() / 1000) - 300 });
  check(await rejects(auth.api.signInSocial({ body: { provider: "apple", idToken: { token: expiredToken, nonce: "n-1" } } })), "expired token → rejected");
  const noNonceToken = await fx.sign(await appleClaims("001.evil", "evil@example.com", "n-1"));
  check(await rejects(auth.api.signInSocial({ body: { provider: "apple", idToken: { token: noNonceToken } } })), "nonce omitted by client → rejected (fail closed)");
  check(db.user.length === before, "rejected attempts created no users");

  // 6. Deleted user re-signs in → fresh user (deletion cascades accounts).
  db.user.splice(db.user.findIndex((u) => u.id === janeId), 1);
  for (let i = db.account.length - 1; i >= 0; i -= 1) if (db.account[i]?.userId === janeId) db.account.splice(i, 1);
  for (let i = db.session.length - 1; i >= 0; i -= 1) if (db.session[i]?.userId === janeId) db.session.splice(i, 1);
  const reborn = await signIn("001.jane", "jane@example.com", { firstName: "Jane", lastName: "Doe" });
  check(Boolean(userIdOf(reborn)) && userIdOf(reborn) !== janeId, "deleted user re-signing in → new user id (starts onboarding)");

  // 7. Apple not configured → provider absent, Google untouched.
  const offDb: MemDb = { user: [], account: [], session: [], verification: [] };
  const offAuth = makeAuth(offDb, { appleJwks: fx.jwks }, false);
  const tok = await fx.sign(await appleClaims("001.off", "off@example.com", "n-1"));
  check(await rejects(offAuth.api.signInSocial({ body: { provider: "apple", idToken: { token: tok, nonce: "n-1" } } })), "Apple not configured → apple sign-in refused");
  const g = await offAuth.api.signInSocial({ body: { provider: "google", callbackURL: "/", disableRedirect: true } });
  check(typeof (g as { url?: string }).url === "string" && (g as { url: string }).url.includes("accounts.google.com"), "Google browser OAuth still returns its authorize URL");
};

run()
  .then(() => {
    if (failures > 0) {
      console.error(`\n${failures} failure(s)`);
      process.exit(1);
    }
    console.log("\nAll Apple linking assertions passed.");
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
