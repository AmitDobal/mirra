/**
 * AMI-218: RevenueCat webhook → entitlement sync, offline on the in-memory D1 shim.
 *   npm run test:revenuecat -w @mirra/api
 * Covers: bad secret, duplicates, every event type, out-of-order, unknown / anonymous user,
 * transfer, sandbox policy, refund, expiry without webhook, Pro credit grant, sync + re-sync.
 */
import { createApp } from "../src/app";
import type { MirraEnv } from "../src/env";
import { createMemoryD1 } from "./lib/memory-d1";
import { runRevenueCatPure } from "./assert-revenuecat-pure";

let failures = 0;
const check = (ok: boolean, label: string, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${ok || !detail ? "" : `  - ${detail}`}`);
  if (!ok) failures += 1;
};

const SECRET = "whsec-test-123";
const NOW = Date.now();
const DAY = 86_400_000;

const run = async () => {
  await runRevenueCatPure(check);

  const { d1, sqlite } = createMemoryD1();
  const app = createApp();
  const baseEnv = { DB: d1, ALLOW_DEV_USER_HEADER: "true", MIRRA_ENV: "local", REVENUECAT_WEBHOOK_SECRET: SECRET };
  const env = (extra: Record<string, string> = {}) => ({ ...baseEnv, ...extra }) as unknown as MirraEnv;
  for (const u of ["u-a", "u-b", "u-c", "u-d"]) sqlite.prepare("INSERT INTO users (id) VALUES (?)").run(u);

  let seq = 0;
  const hook = async (event: Record<string, unknown>, opts: { auth?: string | null; env?: MirraEnv } = {}) => {
    const headers: Record<string, string> = { "content-type": "application/json" };
    const auth = opts.auth === undefined ? `Bearer ${SECRET}` : opts.auth;
    if (auth !== null) headers.authorization = auth;
    const res = await app.request(
      "/v1/webhooks/revenuecat",
      { method: "POST", headers, body: JSON.stringify({ api_version: "1.0", event: { id: `ev-${++seq}`, event_timestamp_ms: NOW + seq, ...event } }) },
      opts.env ?? env(),
    );
    const body = (await res.json().catch(() => ({}))) as { outcome?: string };
    return { status: res.status, outcome: body.outcome };
  };
  const ent = (u: string) =>
    sqlite.prepare("SELECT status, expires_at, product_id, will_renew, last_event_type, environment FROM entitlements WHERE user_id = ?").get(u) as
      | { status: string; expires_at: number | null; product_id: string | null; will_renew: number | null; last_event_type: string; environment: string | null }
      | undefined;
  const call = (uid: string, method: string, path: string, e: MirraEnv = env()) =>
    app.request(path, { method, headers: { "x-mirra-user-id": uid } }, e);

  // --- auth -------------------------------------------------------------------------------
  const purchase = { type: "INITIAL_PURCHASE", app_user_id: "u-a", product_id: "mirra_pro_annual", period_type: "NORMAL", expiration_at_ms: NOW + 365 * DAY, entitlement_ids: ["pro"], environment: "PRODUCTION", store: "APP_STORE" };
  check((await hook(purchase, { auth: "Bearer wrong" })).status === 401, "bad secret → 401");
  check((await hook(purchase, { auth: null })).status === 401, "missing Authorization → 401");
  check((await hook(purchase, { env: env({ REVENUECAT_WEBHOOK_SECRET: "" }) })).status === 401, "secret unset on Worker → 401 (fail closed)");
  check(!ent("u-a"), "rejected calls wrote nothing");
  const bad = await app.request("/v1/webhooks/revenuecat", { method: "POST", headers: { authorization: `Bearer ${SECRET}` }, body: "{not json" }, env());
  check(bad.status === 400, "malformed body → 400", String(bad.status));

  // --- purchase → Pro, read from the API -------------------------------------------------------
  const free = (await (await call("u-a", "GET", "/v1/credits")).json()) as { tier: string; granted: number };
  check(free.tier === "free" && free.granted === 0, `before purchase: free tier, 0 credits (AMI-224) (${free.tier}/${free.granted})`);
  const first = await hook({ ...purchase, id: "ev-fixed-1" });
  check(first.status === 200 && first.outcome === "applied" && ent("u-a")?.status === "active", "INITIAL_PURCHASE → active");
  const me = (await (await call("u-a", "GET", "/v1/me")).json()) as { entitlement: { status: string; productId: string } };
  check(me.entitlement.status === "active" && me.entitlement.productId === "mirra_pro_annual", "GET /v1/me shows active + product");
  const pro = (await (await call("u-a", "GET", "/v1/credits")).json()) as { tier: string; granted: number; remaining: number };
  check(pro.tier === "pro" && pro.granted === 400, `credits: Pro allowance applies once active (${pro.tier}/${pro.granted})`);

  // --- idempotency ---------------------------------------------------------------------------
  const before = JSON.stringify(ent("u-a"));
  const dup = await hook({ ...purchase, id: "ev-fixed-1", type: "EXPIRATION" });
  check(dup.status === 200 && dup.outcome === "duplicate" && JSON.stringify(ent("u-a")) === before, "duplicate event.id → 200 no-op");
  const evCount = (sqlite.prepare("SELECT COUNT(*) AS n FROM payment_events WHERE id = 'ev-fixed-1'").get() as { n: number }).n;
  check(evCount === 1, "duplicate wrote no second payment_events row");

  // --- every event type --------------------------------------------------------------------
  await hook({ ...purchase, type: "RENEWAL", expiration_at_ms: NOW + 400 * DAY });
  check(ent("u-a")?.status === "active" && ent("u-a")?.expires_at === NOW + 400 * DAY, "RENEWAL → active, expiry extended");
  await hook({ ...purchase, type: "PRODUCT_CHANGE", new_product_id: "mirra_pro_monthly", expiration_at_ms: NOW + 400 * DAY });
  check(ent("u-a")?.product_id === "mirra_pro_monthly" && ent("u-a")?.status === "active", "PRODUCT_CHANGE → active, new product");
  await hook({ ...purchase, type: "CANCELLATION", cancel_reason: "UNSUBSCRIBE", expiration_at_ms: NOW + 30 * DAY });
  check(ent("u-a")?.status === "active" && ent("u-a")?.will_renew === 0, "CANCELLATION (auto-renew off) → still active until expiry");
  await hook({ ...purchase, type: "UNCANCELLATION", expiration_at_ms: NOW + 30 * DAY });
  check(ent("u-a")?.status === "active" && ent("u-a")?.will_renew === 1, "UNCANCELLATION → active, renewing");
  await hook({ ...purchase, type: "BILLING_ISSUE", expiration_at_ms: NOW - DAY, grace_period_expiration_at_ms: NOW + 6 * DAY });
  check(ent("u-a")?.status === "grace" && ent("u-a")?.expires_at === NOW + 6 * DAY, "BILLING_ISSUE with grace → grace until grace end");
  check(((await (await call("u-a", "GET", "/v1/credits")).json()) as { tier: string }).tier === "pro", "grace keeps Pro tier");
  await hook({ ...purchase, type: "SUBSCRIPTION_PAUSED", expiration_at_ms: NOW + 5 * DAY });
  check(ent("u-a")?.status === "active" && ent("u-a")?.will_renew === 0, "SUBSCRIPTION_PAUSED → entitled until expiry, not renewing");
  await hook({ ...purchase, type: "EXPIRATION", expiration_at_ms: NOW - 1000 });
  check(ent("u-a")?.status === "expired", "EXPIRATION → expired");
  check(((await (await call("u-a", "GET", "/v1/credits")).json()) as { tier: string }).tier === "free", "expired → free tier credits");

  // --- out-of-order --------------------------------------------------------------------------
  const late = await hook({ ...purchase, type: "RENEWAL", event_timestamp_ms: NOW - DAY, expiration_at_ms: NOW + 30 * DAY });
  check(late.outcome === "stale" && ent("u-a")?.status === "expired", "older RENEWAL after EXPIRATION → stale, stays expired");

  // --- trial, refund, billing issue without grace ---------------------------------------------
  await hook({ ...purchase, app_user_id: "u-b", period_type: "TRIAL", expiration_at_ms: NOW + 7 * DAY });
  check(ent("u-b")?.status === "trial", "INITIAL_PURCHASE period TRIAL → trial");
  await hook({ ...purchase, app_user_id: "u-b", type: "CANCELLATION", cancel_reason: "CUSTOMER_SUPPORT", expiration_at_ms: NOW - 1 });
  check(ent("u-b")?.status === "expired", "refund (CANCELLATION, expiry = refund time) → expired");
  await hook({ ...purchase, app_user_id: "u-c", type: "BILLING_ISSUE", expiration_at_ms: NOW - 1, grace_period_expiration_at_ms: null });
  check(ent("u-c")?.status === "expired", "BILLING_ISSUE without grace, past expiry → expired");

  // --- users -------------------------------------------------------------------------------
  const ghost = await hook({ ...purchase, app_user_id: "nobody" });
  const ghostRow = sqlite.prepare("SELECT outcome FROM payment_events WHERE app_user_id = 'nobody'").get() as { outcome: string } | undefined;
  check(ghost.status === 200 && ghost.outcome === "unknown_user" && ghostRow?.outcome === "unknown_user", "unknown user → 200, logged, no crash");
  await hook({ ...purchase, app_user_id: "$RCAnonymousID:abc", aliases: ["$RCAnonymousID:abc", "u-d"] });
  check(ent("u-d")?.status === "active", "anonymous app_user_id resolves through aliases");

  // --- transfer ------------------------------------------------------------------------------
  const tr = await hook({ type: "TRANSFER", transferred_from: ["u-d"], transferred_to: ["u-c"] });
  check(tr.outcome === "applied" && ent("u-c")?.status === "active" && ent("u-d")?.status === "expired", "TRANSFER moves Pro: to=active, from=expired");

  // --- filters -------------------------------------------------------------------------------
  check((await hook({ ...purchase, app_user_id: "u-b", entitlement_ids: ["other"] })).outcome === "ignored", "other entitlement id → ignored");
  check((await hook({ type: "TEST", app_user_id: "u-b" })).outcome === "ignored", "TEST / unknown event type → ignored (200)");
  const sbx = { ...purchase, app_user_id: "u-b", environment: "SANDBOX" };
  check((await hook(sbx, { env: env({ REVENUECAT_IGNORE_SANDBOX: "true" }) })).outcome === "sandbox_ignored" && ent("u-b")?.status === "expired", "REVENUECAT_IGNORE_SANDBOX=true drops sandbox");
  check((await hook(sbx)).outcome === "applied" && ent("u-b")?.environment === "SANDBOX", "default: sandbox applied (App Review) and tagged SANDBOX");

  // --- expiry without a webhook ----------------------------------------------------------------
  sqlite.prepare("UPDATE entitlements SET status = 'active', expires_at = ? WHERE user_id = 'u-b'").run(NOW - 1000);
  const meLate = (await (await call("u-b", "GET", "/v1/me")).json()) as { entitlement: { status: string } };
  check(meLate.entitlement.status === "expired", "past expiry, no EXPIRATION webhook → /v1/me says expired");

  // --- sync + reconcile --------------------------------------------------------------------------
  const s0 = (await (await call("u-a", "POST", "/v1/me/subscription/sync")).json()) as { reconciled: boolean; entitlement: { status: string } };
  check(s0.reconciled === false && s0.entitlement.status === "expired", "sync without RC key → stored row, reconciled=false");
  const realFetch = globalThis.fetch;
  let rcAuth = "";
  globalThis.fetch = (async (_u: string, init?: RequestInit) => {
    rcAuth = String((init?.headers as Record<string, string>)?.Authorization ?? "");
    const exp = new Date(NOW + 30 * DAY).toISOString();
    return new Response(JSON.stringify({ subscriber: { entitlements: { pro: { expires_date: exp, product_identifier: "mirra_pro_monthly" } }, subscriptions: { mirra_pro_monthly: { expires_date: exp, period_type: "normal", is_sandbox: true, store: "app_store" } } } }), { status: 200 });
  }) as typeof fetch;
  try {
    const keyed = env({ REVENUECAT_SECRET_API_KEY: "sk_test" });
    const s1 = (await (await call("u-a", "POST", "/v1/me/subscription/sync", keyed)).json()) as { reconciled: boolean; entitlement: { status: string } };
    check(s1.reconciled && s1.entitlement.status === "active" && rcAuth === "Bearer sk_test", "sync with RC key → REST truth applied (active)");
    let last = 200;
    for (let i = 0; i < 10; i += 1) last = (await call("u-a", "POST", "/v1/me/subscription/sync", keyed)).status;
    check(last === 429, "sync rate-limited (10 / 10 min)", String(last));
  } finally {
    globalThis.fetch = realFetch;
  }

  // --- dev grant is dead in production -------------------------------------------------------------
  const prodDev = await app.request("/v1/credits/dev/entitlement", { method: "POST", headers: { "x-mirra-user-id": "u-b", "content-type": "application/json" }, body: JSON.stringify({ status: "active" }) }, env({ MIRRA_ENV: "production" }));
  check(prodDev.status === 404 || prodDev.status === 401, `dev Pro grant blocked when MIRRA_ENV=production (${prodDev.status})`);

  console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILURE(S)`);
  process.exit(failures === 0 ? 0 : 1);
};

void run();
