/**
 * AMI-219: AdminOps `resyncSubscription` offline (in-memory D1, every migration applied).
 *   npm run test:admin-ops -w @mirra/api   (runs after assert-admin-ops.ts)
 * Covers: reconciler not configured, user with no subscription anywhere, active + sandbox pull,
 * RevenueCat losing the entitlement (expired), RevenueCat down, support role, wrong token,
 * deleted / unknown user, and that every applied sync is audited.
 */
import { createDb } from "../src/db";
import { signActorToken, type AdminRole } from "../src/lib/admin-ops/actor-token";
import { roleMay } from "../src/lib/admin-ops/policy";
import { stubObjectStore } from "../src/ports/object-store";
import {
  stubSubscriptionReconciler,
  type SubscriberEntitlement,
  type SubscriptionReconciler,
} from "../src/ports/subscription-reconciler";
import type { AdminOpsDeps } from "../src/services/admin-ops/common";
import { resyncSubscriptionOp } from "../src/services/admin-ops/subscription";
import type { MirraEnv } from "../src/env";
import { createMemoryD1 } from "./lib/memory-d1";

let failures = 0;
const check = (ok: boolean, label: string, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${ok || !detail ? "" : `  - ${detail}`}`);
  if (!ok) failures += 1;
};

const SECRET = "test-admin-rpc-secret-0123456789abcdef";
const NOW = Date.UTC(2026, 11, 3, 12);
const DAY = 86_400_000;
const { d1, sqlite } = createMemoryD1();
const db = createDb(d1);
const env = { ADMIN_RPC_SIGNING_SECRET: SECRET } as MirraEnv;

const one = (sql: string, ...a: (string | number)[]) => sqlite.prepare(sql).get(...a) as Record<string, unknown> | undefined;
const count = (sql: string, ...a: (string | number)[]) => Number(one(sql, ...a)?.n ?? -1);
const exec = (sql: string, ...a: (string | number | null)[]) => sqlite.prepare(sql).run(...a);

const token = (tgt: string, role: AdminRole = "owner", act = "resyncSubscription") =>
  signActorToken(SECRET, { adminId: "adm_1", name: "owner@example.com", role, act, tgt, now: NOW });

const ent = (over: Partial<SubscriberEntitlement> = {}): SubscriberEntitlement => ({
  productId: "mirra_pro_monthly",
  expiresAtMs: NOW + 20 * DAY,
  gracePeriodExpiresAtMs: null,
  periodType: "normal",
  isSandbox: false,
  store: "app_store",
  willRenew: true,
  billingIssue: false,
  ...over,
});

/** Fake RevenueCat: per-user answers; `throw` simulates RevenueCat down. */
const fakeReconciler = (answers: Record<string, SubscriberEntitlement | null | "throw">): SubscriptionReconciler => ({
  configured: true,
  fetchSubscriber: async (id) => {
    const a = answers[id];
    if (a === "throw") throw new Error("RevenueCat subscribers 503");
    return { appUserId: id, entitlement: a ?? null };
  },
});

const depsWith = (reconciler: SubscriptionReconciler): AdminOpsDeps => ({ db, env, store: stubObjectStore, reconciler, now: () => NOW });
const audits = (uid: string) => count("SELECT COUNT(*) n FROM audit_log WHERE user_id=? AND action='admin.subscription_resync'", uid);
const seed = (uid: string) => exec("INSERT INTO users (id, name) VALUES (?, ?)", uid, `t:${uid}`);

const run = async () => {
  for (const u of ["free", "pro", "sandbox", "lapsed", "down"]) seed(u);
  check(roleMay("owner", "resyncSubscription") && roleMay("support", "resyncSubscription"), "policy: owner and support may re-sync");

  // Reconciler not configured: clear refusal, nothing written, nothing audited.
  const off = await resyncSubscriptionOp(depsWith(stubSubscriptionReconciler), { userId: "free", reason: "check state", actor: await token("free") });
  check(!off.ok && off.code === "not_configured" && /REVENUECAT_SECRET_API_KEY/.test(off.message), "not configured: clear refusal");
  check(count("SELECT COUNT(*) n FROM entitlements") === 0 && audits("free") === 0, "not configured: no write, no audit");

  const rc = fakeReconciler({ pro: ent(), sandbox: ent({ isSandbox: true, periodType: "trial" }), lapsed: null, down: "throw" });

  // User with no subscription on either side: status none, no entitlement row, audited.
  const none = await resyncSubscriptionOp(depsWith(rc), { userId: "free", reason: "user asked", actor: await token("free", "support") });
  check(none.ok && none.status === "none" && !none.changed, "no subscription: status none, unchanged", JSON.stringify(none));
  check(count("SELECT COUNT(*) n FROM entitlements WHERE user_id='free'") === 0 && audits("free") === 1, "no subscription: no row written, audit kept");

  // Active production subscriber.
  const pro = await resyncSubscriptionOp(depsWith(rc), { userId: "pro", reason: "missed webhook", actor: await token("pro") });
  const proRow = one("SELECT status, environment, store, will_renew, last_event_type FROM entitlements WHERE user_id='pro'");
  check(pro.ok && pro.status === "active" && pro.changed && pro.expiresAtMs === NOW + 20 * DAY, "active: status + expiry returned", JSON.stringify(pro));
  check(proRow?.status === "active" && proRow?.environment === "PRODUCTION" && proRow?.store === "APP_STORE" && proRow?.will_renew === 1, "active: row written", JSON.stringify(proRow));
  check(count("SELECT COUNT(*) n FROM payment_events WHERE user_id='pro' AND type='RECONCILE' AND outcome='applied'") === 1, "active: RECONCILE event logged");
  const meta = JSON.parse(String(one("SELECT meta_json m FROM audit_log WHERE user_id='pro' AND action='admin.subscription_resync'")?.m ?? "{}"));
  check(meta.by === "adm_1" && meta.reason === "missed webhook" && meta.status === "active" && !("actor" in meta), "active: audit row has admin + reason, no token");

  // Second run with the same answer: nothing changed.
  const again = await resyncSubscriptionOp(depsWith(rc), { userId: "pro", reason: "double check", actor: await token("pro") });
  check(again.ok && !again.changed, "repeat: changed=false");

  // Sandbox trial: recorded as SANDBOX so the console can flag it.
  const sb = await resyncSubscriptionOp(depsWith(rc), { userId: "sandbox", reason: "tester", actor: await token("sandbox") });
  check(sb.ok && sb.status === "trial" && one("SELECT environment e FROM entitlements WHERE user_id='sandbox'")?.e === "SANDBOX", "sandbox: trial stored with SANDBOX env");

  // RevenueCat no longer has the entitlement but D1 still says active: written as expired.
  exec("INSERT INTO entitlements (user_id, status, expires_at, updated_at, last_event_at) VALUES ('lapsed', 'active', ?, ?, ?)", NOW + DAY, NOW - DAY, NOW - DAY);
  const lapsed = await resyncSubscriptionOp(depsWith(rc), { userId: "lapsed", reason: "refund", actor: await token("lapsed") });
  check(lapsed.ok && lapsed.status === "expired" && lapsed.changed, "lapsed: RevenueCat empty -> expired", JSON.stringify(lapsed));

  // RevenueCat down: refusal, no write, no audit.
  const down = await resyncSubscriptionOp(depsWith(rc), { userId: "down", reason: "outage", actor: await token("down") });
  check(!down.ok && down.code === "upstream_error" && !/503/.test(down.message), "RevenueCat down: generic refusal");
  check(count("SELECT COUNT(*) n FROM entitlements WHERE user_id='down'") === 0 && audits("down") === 0, "RevenueCat down: no write, no audit");

  // Token bound to another method, unknown / deleted user, bad input.
  const wrong = await resyncSubscriptionOp(depsWith(rc), { userId: "pro", reason: "wrong token", actor: await token("pro", "owner", "adjustCredits") });
  check(!wrong.ok && wrong.code === "TOKEN_WRONG_ACTION", "token: a credits token cannot re-sync");
  const ghost = await resyncSubscriptionOp(depsWith(rc), { userId: "deleted-user", reason: "ghost", actor: await token("deleted-user") });
  check(!ghost.ok && ghost.code === "not_found", "deleted user: not_found, no RevenueCat call needed");
  const bad = await resyncSubscriptionOp(depsWith(rc), { userId: "pro", reason: "x", actor: await token("pro") });
  check(!bad.ok && bad.code === "invalid_input", "input: short reason refused");
};

await run();
if (failures > 0) {
  console.error(`\n${failures} admin-ops subscription check(s) failed`);
  process.exit(1);
}
console.log("\nadmin-ops subscription: all checks passed");
