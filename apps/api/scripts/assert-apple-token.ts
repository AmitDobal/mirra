/**
 * AMI-217 offline assertions: Apple id-token verifier, config gate, REST adapter
 * (client secret + form bodies), revoke-on-delete service. No network.
 *   npm run test:apple -w @mirra/api
 */
import { exportPKCS8, exportSPKI, generateKeyPair, importSPKI, jwtVerify } from "jose";

import { createAppleIdentityRest } from "../src/adapters/apple-identity-rest";
import { getAppleConfig } from "../src/lib/apple-config";
import { verifyAppleIdToken } from "../src/lib/apple-id-token";
import { authProviderFlags, buildSocialProviders } from "../src/lib/auth-providers";
import type { AppleIdentityPort } from "../src/ports/apple-identity";
import { revokeAppleAccounts } from "../src/services/apple-tokens";
import { appleClaims, BUNDLE_ID, createAppleFixture, SERVICES_ID } from "./lib/apple-fixture";

let failures = 0;
const check = (ok: boolean, label: string) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
  if (!ok) failures += 1;
};

const run = async () => {
  const fx = await createAppleFixture();
  const audiences = [BUNDLE_ID, SERVICES_ID];
  const opts = { audiences, jwks: fx.jwks };
  const now = Math.floor(Date.now() / 1000);
  const claims = await appleClaims("001.apple", "a@x.com", "raw-nonce");

  // --- verifier ---
  const ok = await verifyAppleIdToken(await fx.sign(claims), "raw-nonce", opts);
  check(ok.ok && ok.claims.sub === "001.apple", "valid token + raw nonce (claim = sha256) → ok");
  const plain = await verifyAppleIdToken(await fx.sign({ ...claims, nonce: "raw-nonce" }), "raw-nonce", opts);
  check(plain.ok, "claim equal to raw nonce → ok");
  const svc = await verifyAppleIdToken(await fx.sign(claims, { aud: SERVICES_ID }), "raw-nonce", opts);
  check(svc.ok, "aud = Services ID → ok");
  const expired = await verifyAppleIdToken(await fx.sign(claims, { iatSec: now - 900, expSec: now - 300 }), "raw-nonce", opts);
  check(!expired.ok && expired.reason === "expired", "expired token → expired");
  const old = await verifyAppleIdToken(await fx.sign(claims, { iatSec: now - 7200, expSec: now + 600 }), "raw-nonce", opts);
  check(!old.ok, "iat older than 1 h → rejected");
  const aud = await verifyAppleIdToken(await fx.sign(claims, { aud: "host.exp.Exponent" }), "raw-nonce", opts);
  check(!aud.ok && aud.reason === "wrong_audience", "Expo Go audience (host.exp.Exponent) → wrong_audience");
  const iss = await verifyAppleIdToken(await fx.sign(claims, { iss: "https://evil.example" }), "raw-nonce", opts);
  check(!iss.ok && iss.reason === "wrong_issuer", "wrong issuer → wrong_issuer");
  const badNonce = await verifyAppleIdToken(await fx.sign(claims), "other-nonce", opts);
  check(!badNonce.ok && badNonce.reason === "nonce_mismatch", "bad nonce → nonce_mismatch");
  const noNonce = await verifyAppleIdToken(await fx.sign(claims), undefined, opts);
  check(!noNonce.ok && noNonce.reason === "missing_nonce", "missing nonce → fail closed");
  const forged = await verifyAppleIdToken(await fx.sign(claims, { foreign: true }), "raw-nonce", opts);
  check(!forged.ok && forged.reason === "invalid", "token signed by another key → invalid");
  const junk = await verifyAppleIdToken("not.a.jwt", "raw-nonce", opts);
  check(!junk.ok, "garbage token → rejected");

  // --- config gate ---
  const ec = await generateKeyPair("ES256", { extractable: true });
  const pem = await exportPKCS8(ec.privateKey);
  const full = { APPLE_CLIENT_ID: SERVICES_ID, APPLE_TEAM_ID: "TEAM123", APPLE_KEY_ID: "KEY123", APPLE_PRIVATE_KEY: pem.replace(/\n/g, "\\n") };
  const cfg = getAppleConfig(full);
  check(cfg !== null && cfg.bundleId === BUNDLE_ID && cfg.privateKey.includes("\n"), "full env → config, default bundle id, PEM newlines restored");
  check(JSON.stringify(cfg?.audiences) === JSON.stringify(audiences), "audiences = [bundle id, Services ID]");
  for (const key of Object.keys(full)) {
    const partial = { ...full, [key]: "" };
    check(getAppleConfig(partial) === null, `missing ${key} → Apple off`);
  }
  const off = buildSocialProviders({ GOOGLE_CLIENT_ID: "g", GOOGLE_CLIENT_SECRET: "s" });
  check("google" in off && !("apple" in off), "Apple not configured → only Google provider");
  check(JSON.stringify(authProviderFlags({ GOOGLE_CLIENT_ID: "g", GOOGLE_CLIENT_SECRET: "s" })) === '{"google":true,"apple":false}', "flags: apple false when unset");
  check(authProviderFlags(full).apple && !authProviderFlags(full).google, "flags: apple true when configured");
  check("apple" in buildSocialProviders(full), "Apple configured → apple provider registered");

  // --- REST adapter (fake fetch) ---
  if (!cfg) throw new Error("config expected");
  const calls: { url: string; body: URLSearchParams }[] = [];
  let status = 200;
  const rest = createAppleIdentityRest(cfg, async (url, init) => {
    calls.push({ url, body: new URLSearchParams(String(init.body)) });
    return new Response(JSON.stringify({ refresh_token: "r-1", access_token: "a-1" }), { status });
  });
  const grant = await rest.exchangeCode("code-123");
  check(grant.refreshToken === "r-1" && grant.accessToken === "a-1", "exchangeCode parses tokens");
  const ex = calls[0];
  check(ex?.url === "https://appleid.apple.com/auth/token" && ex.body.get("grant_type") === "authorization_code" && ex.body.get("code") === "code-123" && ex.body.get("client_id") === BUNDLE_ID, "exchange posts code + client_id = bundle id");
  const pub = await importSPKI(await exportSPKI(ec.publicKey), "ES256");
  const secret = await jwtVerify(ex?.body.get("client_secret") ?? "", pub, { issuer: "TEAM123", audience: "https://appleid.apple.com", subject: BUNDLE_ID });
  check(secret.protectedHeader.kid === "KEY123" && secret.protectedHeader.alg === "ES256", "client_secret = ES256 JWT, kid/iss/sub/aud correct");
  await rest.revokeToken("r-1", "refresh_token");
  const rv = calls[1];
  check(rv?.url === "https://appleid.apple.com/auth/revoke" && rv.body.get("token") === "r-1" && rv.body.get("token_type_hint") === "refresh_token", "revoke posts token + hint");
  status = 400;
  let threw = false;
  try { await rest.revokeToken("r-1", "refresh_token"); } catch { threw = true; }
  check(threw, "revoke non-2xx throws (service counts it)");

  // --- revoke-on-delete service ---
  const revoked: string[] = [];
  const fake: AppleIdentityPort = {
    exchangeCode: async () => ({ refreshToken: null, accessToken: null }),
    revokeToken: async (token, hint) => {
      if (token === "boom") throw new Error("apple down");
      revoked.push(`${hint}:${token}`);
    },
  };
  const quiet = () => {};
  const s1 = await revokeAppleAccounts(fake, [{ id: "1", refreshToken: "r", accessToken: "a" }], quiet);
  check(s1.revoked === 1 && revoked[0] === "refresh_token:r", "prefers refresh token");
  const s2 = await revokeAppleAccounts(fake, [{ id: "2", refreshToken: null, accessToken: "a" }], quiet);
  check(s2.revoked === 1 && revoked[1] === "access_token:a", "falls back to access token");
  const s3 = await revokeAppleAccounts(fake, [{ id: "3", refreshToken: null, accessToken: null }], quiet);
  check(s3.skipped === 1 && s3.revoked === 0, "no stored token → skipped, no throw");
  const s4 = await revokeAppleAccounts(null, [{ id: "4", refreshToken: "r", accessToken: null }], quiet);
  check(s4.skipped === 1, "Apple not configured → skipped, deletion continues");
  const s5 = await revokeAppleAccounts(fake, [{ id: "5", refreshToken: "boom", accessToken: null }], quiet);
  check(s5.failed === 1, "Apple down → counted failed, never throws");
  const s6 = await revokeAppleAccounts(fake, [], quiet);
  check(s6.revoked + s6.skipped + s6.failed === 0, "Google-only user → no Apple calls");
};

run()
  .then(() => {
    if (failures > 0) {
      console.error(`\n${failures} failure(s)`);
      process.exit(1);
    }
    console.log("\nAll Apple token assertions passed.");
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
