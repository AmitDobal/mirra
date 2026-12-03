/**
 * AMI-216: AdminOps RPC services offline (in-memory D1, every migration applied).
 *   npm run test:admin-ops -w @mirra/api
 * Covers: actor token (signature, act/tgt binding, expiry, replay, missing secret), role rules,
 * credit bounds + the reserve guard honouring admin credits, onboarding reset, suspend/unsuspend,
 * account delete (owner only, typed confirm, audit row survives).
 */
import { createDb } from "../src/db";
import { signActorToken, verifyActorToken, type AdminRole } from "../src/lib/admin-ops/actor-token";
import { ADMIN_CREDITS_MAX_PER_PERIOD, checkCreditsDelta } from "../src/lib/admin-ops/policy";
import { periodOf } from "../src/lib/ai-credits";
import { isSuspendedUser } from "../src/middleware/auth";
import { stubObjectStore, type ObjectStore } from "../src/ports/object-store";
import { stubSubscriptionReconciler } from "../src/ports/subscription-reconciler";
import { deleteAccount, resetOnboarding, setSuspended } from "../src/services/admin-ops/account";
import type { AdminOpsDeps } from "../src/services/admin-ops/common";
import { adjustCredits } from "../src/services/admin-ops/credits";
import { reserveCredits } from "../src/services/credits-reservations";
import type { MirraEnv } from "../src/env";
import { createMemoryD1 } from "./lib/memory-d1";

let failures = 0;
const check = (ok: boolean, label: string, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${ok || !detail ? "" : `  - ${detail}`}`);
  if (!ok) failures += 1;
};

const SECRET = "test-admin-rpc-secret-0123456789abcdef";
const { d1, sqlite } = createMemoryD1();
const db = createDb(d1);
const env = { ADMIN_RPC_SIGNING_SECRET: SECRET, AI_CREDITS_MODE: "enforce" } as MirraEnv;
const wiped: string[] = [];
const store: ObjectStore = { ...stubObjectStore, deletePrefix: async (p: string) => void wiped.push(p) };
const deps: AdminOpsDeps = { db, env, store, reconciler: stubSubscriptionReconciler, now: () => Date.now() };

const one = (sql: string, ...args: (string | number | null)[]) => sqlite.prepare(sql).get(...args) as Record<string, unknown> | undefined;
const count = (sql: string, ...args: (string | number | null)[]) => Number(one(sql, ...args)?.n ?? -1);
const exec = (sql: string, ...args: (string | number | null)[]) => sqlite.prepare(sql).run(...args);

const token = (act: string, tgt: string, role: AdminRole = "owner", extra: { now?: number; secret?: string } = {}) =>
  signActorToken(extra.secret ?? SECRET, { adminId: "adm_1", name: "owner@example.com", role, act, tgt, now: extra.now });

const seed = (uid: string) => {
  exec("INSERT INTO users (id, name) VALUES (?, ?)", uid, `t:${uid}`);
  exec("INSERT INTO profiles (user_id, timezone, onboarding_completed_at) VALUES (?, 'UTC', ?)", uid, Date.now());
  exec("INSERT INTO sessions (id, expires_at, token, user_id) VALUES (?, ?, ?, ?)", `s-${uid}`, Date.now() + 1e7, `tok-${uid}`, uid);
};

const tokenCases = async () => {
  const now = Date.now();
  const good = await token("adjustCredits", "u1");
  check((await verifyActorToken(SECRET, good, { act: "adjustCredits", tgt: "u1", now })).ok, "token: valid signature verifies");
  const wrongAct = await verifyActorToken(SECRET, good, { act: "deleteAccount", tgt: "u1", now });
  check(!wrongAct.ok && wrongAct.code === "TOKEN_WRONG_ACTION", "token: bound to its method");
  const wrongTgt = await verifyActorToken(SECRET, good, { act: "adjustCredits", tgt: "u2", now });
  check(!wrongTgt.ok && wrongTgt.code === "TOKEN_WRONG_ACTION", "token: bound to its target");
  const old = await token("adjustCredits", "u1", "owner", { now: now - 120_000 });
  const expired = await verifyActorToken(SECRET, old, { act: "adjustCredits", tgt: "u1", now });
  check(!expired.ok && expired.code === "TOKEN_EXPIRED", "token: expires after 60 s");
  const forged = await token("adjustCredits", "u1", "owner", { secret: "another-secret-another-secret-12345" });
  const bad = await verifyActorToken(SECRET, forged, { act: "adjustCredits", tgt: "u1", now });
  check(!bad.ok && bad.code === "TOKEN_INVALID", "token: wrong secret refused");
  const tampered = good.replace(/^v1\.[^.]+/, (p) => `${p.slice(0, -2)}AA`);
  check(!(await verifyActorToken(SECRET, tampered, { act: "adjustCredits", tgt: "u1", now })).ok, "token: tampered payload refused");
  const noSecret = await verifyActorToken("short", good, { act: "adjustCredits", tgt: "u1", now });
  check(!noSecret.ok && noSecret.code === "ADMIN_RPC_NOT_CONFIGURED", "token: short or missing secret refuses every write");
};

const creditCases = async () => {
  seed("u1");
  const period = periodOf();
  check(checkCreditsDelta("support", 101, 0).ok === false && checkCreditsDelta("owner", 500, 0).ok, "policy: support 100 / owner 500 per op");

  const r1 = await adjustCredits(deps, { userId: "u1", delta: 300, reason: "launch goodwill", actor: await token("adjustCredits", "u1") });
  check(r1.ok && r1.adminBonus === 300 && r1.remaining === 300, "credits: owner +300 on top of the free grant (0 since AMI-224)", JSON.stringify(r1));
  check(count("SELECT COUNT(*) n FROM ai_credit_ledger WHERE user_id='u1' AND kind='admin' AND delta=300") === 1, "credits: ledger row kind admin");
  check(count("SELECT COUNT(*) n FROM audit_log WHERE user_id='u1' AND action='admin.credits_adjust'") === 1, "credits: audit row written");

  const replayTok = await token("adjustCredits", "u1");
  await adjustCredits(deps, { userId: "u1", delta: 1, reason: "first use", actor: replayTok });
  const replay = await adjustCredits(deps, { userId: "u1", delta: 1, reason: "second use", actor: replayTok });
  check(!replay.ok && replay.code === "TOKEN_REPLAYED", "credits: a token works once");

  const support = await adjustCredits(deps, { userId: "u1", delta: 150, reason: "too much", actor: await token("adjustCredits", "u1", "support") });
  check(!support.ok && support.code === "over_op_limit", "credits: support capped per op");
  const over = await adjustCredits(deps, { userId: "u1", delta: 500, reason: "cap test", actor: await token("adjustCredits", "u1") });
  const over2 = await adjustCredits(deps, { userId: "u1", delta: 500, reason: "cap test", actor: await token("adjustCredits", "u1") });
  check(over.ok && !over2.ok && over2.code === "over_period_limit", `credits: monthly admin cap ${ADMIN_CREDITS_MAX_PER_PERIOD}`);
  const below = await adjustCredits(deps, { userId: "u1", delta: -500, reason: "remove", actor: await token("adjustCredits", "u1") });
  const below2 = await adjustCredits(deps, { userId: "u1", delta: -500, reason: "remove", actor: await token("adjustCredits", "u1") });
  check(below.ok && !below2.ok && below2.code === "below_zero", "credits: only admin-given credits can be removed");
  const zero = await adjustCredits(deps, { userId: "u1", delta: 0, reason: "noop", actor: await token("adjustCredits", "u1") });
  const short = await adjustCredits(deps, { userId: "u1", delta: 5, reason: "x", actor: await token("adjustCredits", "u1") });
  check(!zero.ok && !short.ok && short.code === "invalid_input", "credits: zero delta and empty reason refused");
  const ghost = await adjustCredits(deps, { userId: "nobody", delta: 5, reason: "ghost", actor: await token("adjustCredits", "nobody") });
  check(!ghost.ok && ghost.code === "not_found", "credits: unknown user refused");
  const row = one("SELECT admin_bonus a FROM ai_credit_periods WHERE user_id='u1' AND period=?", period);
  const sum = count("SELECT COALESCE(SUM(delta),0) n FROM ai_credit_ledger WHERE user_id='u1' AND kind='admin'");
  check(Number(row?.a) === sum, "credits: admin_bonus equals the admin ledger sum", `${row?.a} vs ${sum}`);

  // Reserve guard (enforce): grant + bonus spent past the absolute cap, admin credits still spendable.
  seed("u2");
  await adjustCredits(deps, { userId: "u2", delta: 2, reason: "guard", actor: await token("adjustCredits", "u2") });
  // AMI-224: free users never reach reserve (gate first), so the guard is exercised on the Pro ceiling.
  exec("UPDATE ai_credit_periods SET bonus = 650, spent = 600 WHERE user_id='u2' AND period=?", period);
  // The memory D1 shim reports batch meta.changes = 0, so reserveCredits always throws here; count the
  // reservation rows the guarded INSERT actually wrote instead (coach costs 1 credit).
  const reserve = () => reserveCredits(db, env, { userId: "u2", feature: "coach", tier: "pro", mode: "enforce" }).catch(() => null);
  for (let i = 0; i < 3; i++) await reserve();
  const held = count("SELECT COUNT(*) n FROM ai_credit_reservations WHERE user_id='u2'");
  check(held === 2, "reserve: admin credits sit on top of the 600 Pro ceiling, then enforce blocks", `held ${held}`);
};

const accountCases = async () => {
  seed("u3");
  const reset = await resetOnboarding(deps, { userId: "u3", reason: "user asked", actor: await token("resetOnboarding", "u3", "support") });
  check(reset.ok && reset.wasCompleted && one("SELECT onboarding_completed_at c FROM profiles WHERE user_id='u3'")?.c === null, "onboarding: reset clears completion");
  const crossed = await resetOnboarding(deps, { userId: "u3", reason: "wrong token", actor: await token("adjustCredits", "u3") });
  check(!crossed.ok && crossed.code === "TOKEN_WRONG_ACTION", "onboarding: a credits token cannot reset");

  const sus = await setSuspended(deps, { userId: "u3", suspended: true, reason: "abuse report", actor: await token("suspendUser", "u3", "support") });
  check(sus.ok && sus.sessionsRevoked === 1 && Number(one("SELECT banned b FROM users WHERE id='u3'")?.b) === 1, "suspend: banned + sessions revoked");
  check(count("SELECT COUNT(*) n FROM sessions WHERE user_id='u3'") === 0, "suspend: no sessions left");
  check(isSuspendedUser({ banned: true }) && isSuspendedUser({ banned: 1 }) && !isSuspendedUser({ banned: false }) && !isSuspendedUser({}), "requireAuth: suspended check");
  const wrongAct = await setSuspended(deps, { userId: "u3", suspended: false, reason: "lift", actor: await token("suspendUser", "u3") });
  check(!wrongAct.ok && wrongAct.code === "TOKEN_WRONG_ACTION", "unsuspend: needs an unsuspendUser token");
  const un = await setSuspended(deps, { userId: "u3", suspended: false, reason: "lift", actor: await token("unsuspendUser", "u3") });
  check(un.ok && un.changed && Number(one("SELECT banned b FROM users WHERE id='u3'")?.b) === 0, "unsuspend: banned cleared");

  const bySupport = await deleteAccount(deps, { userId: "u3", confirmUserId: "u3", reason: "user request", actor: await token("deleteAccount", "u3", "support") });
  check(!bySupport.ok && bySupport.code === "forbidden_role", "delete: owner only");
  const mismatch = await deleteAccount(deps, { userId: "u3", confirmUserId: "u4", reason: "user request", actor: await token("deleteAccount", "u3") });
  check(!mismatch.ok && mismatch.code === "confirm_mismatch", "delete: typed confirmation must match");
  const del = await deleteAccount(deps, { userId: "u3", confirmUserId: "u3", reason: "user request", actor: await token("deleteAccount", "u3") });
  check(del.ok && count("SELECT COUNT(*) n FROM users WHERE id='u3'") === 0 && count("SELECT COUNT(*) n FROM profiles WHERE user_id='u3'") === 0, "delete: user and profile gone");
  check(wiped.some((p) => p === "meal/u3/"), "delete: media wiped through the ObjectStore port");
  check(count("SELECT COUNT(*) n FROM audit_log WHERE user_id IS NULL AND action='admin.account_delete'") === 1, "delete: audit row outlives the account");
  check(count("SELECT COUNT(*) n FROM users WHERE id='u1'") === 1, "delete: bystander untouched");
};

await tokenCases();
await creditCases();
await accountCases();
if (failures > 0) {
  console.error(`\n${failures} admin-ops check(s) failed`);
  process.exit(1);
}
console.log("\nadmin-ops: all checks passed");
