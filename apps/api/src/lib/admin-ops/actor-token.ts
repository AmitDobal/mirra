/**
 * AMI-216: signed admin actor token for AdminOps RPC (same scheme as hitdm security fix 07b).
 *
 * The admin Worker (`mirra-admin`, repo mirra-web `apps/admin/src/server/ops-token.ts`) mints one
 * token per RPC call with the shared secret `ADMIN_RPC_SIGNING_SECRET` (set on BOTH Workers). This
 * Worker never trusts an admin id or role sent as plain input, only claims inside a token whose
 * HMAC verifies.
 *
 * Format: `v1.<base64url(JSON claims)>.<base64url(HMAC-SHA256(secret, "v1." + payload))>`
 * Claims: { v, sub (admin id), name (admin email), role, act (RPC method), tgt (target id), iat, exp, nonce }.
 * Rules: lifetime <= TOKEN_MAX_LIFETIME_MS, not expired, not issued in the future; `act` + `tgt` must
 * match the call; constant-time signature compare; nonce burned once in D1 (`admin_rpc_nonces`).
 */
import type { AppDB } from "../../db";
import { raw } from "../../services/credits-ledger";

export const ADMIN_ROLES = ["owner", "support"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export type ActorClaims = {
  v: 1;
  sub: string;
  name: string;
  role: AdminRole;
  act: string;
  tgt: string;
  iat: number;
  exp: number;
  nonce: string;
};

/** Verified actor, as the AdminOps services see it. */
export type Actor = { adminId: string; name: string; role: AdminRole };

export const TOKEN_MAX_LIFETIME_MS = 120_000;
const MAX_SKEW_MS = 30_000;
const MIN_SECRET_LENGTH = 32;

export type TokenError =
  | "ADMIN_RPC_NOT_CONFIGURED"
  | "TOKEN_INVALID"
  | "TOKEN_EXPIRED"
  | "TOKEN_WRONG_ACTION"
  | "TOKEN_REPLAYED";

const enc = new TextEncoder();

const toB64Url = (bytes: Uint8Array): string => {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const fromB64Url = (s: string): Uint8Array | null => {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) return null;
  try {
    const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
};

const hmac = async (secret: string, data: string): Promise<Uint8Array> => {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
};

const constantTimeEqual = (a: Uint8Array, b: Uint8Array): boolean => {
  let diff = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
};

export const secretUsable = (secret: string | undefined | null): secret is string =>
  typeof secret === "string" && secret.length >= MIN_SECRET_LENGTH;

/** Reference signer (tests + the admin Worker's copy). */
export const signActorToken = async (
  secret: string,
  input: { adminId: string; name: string; role: AdminRole; act: string; tgt: string; now?: number; ttlMs?: number; nonce?: string },
): Promise<string> => {
  const iat = input.now ?? Date.now();
  const claims: ActorClaims = {
    v: 1,
    sub: input.adminId,
    name: input.name,
    role: input.role,
    act: input.act,
    tgt: input.tgt,
    iat,
    exp: iat + Math.min(input.ttlMs ?? 60_000, TOKEN_MAX_LIFETIME_MS),
    nonce: input.nonce ?? toB64Url(crypto.getRandomValues(new Uint8Array(18))),
  };
  const payload = `v1.${toB64Url(enc.encode(JSON.stringify(claims)))}`;
  return `${payload}.${toB64Url(await hmac(secret, payload))}`;
};

const isStr = (v: unknown, max: number): v is string => typeof v === "string" && v.length > 0 && v.length <= max;

const parseClaims = (raw: unknown): ActorClaims | null => {
  if (!raw || typeof raw !== "object") return null;
  const c = raw as Record<string, unknown>;
  if (c.v !== 1) return null;
  if (!isStr(c.sub, 64) || !isStr(c.name, 254) || !isStr(c.act, 64) || !isStr(c.tgt, 120) || !isStr(c.nonce, 64)) return null;
  if (!(ADMIN_ROLES as readonly unknown[]).includes(c.role)) return null;
  if (!Number.isSafeInteger(c.iat) || !Number.isSafeInteger(c.exp)) return null;
  return c as ActorClaims;
};

/** Signature, lifetime and (act, tgt) binding. Does NOT burn the nonce (see `authorizeActor`). */
export const verifyActorToken = async (
  secret: string | undefined | null,
  token: unknown,
  expect: { act: string; tgt: string; now: number },
): Promise<{ ok: true; claims: ActorClaims } | { ok: false; code: TokenError }> => {
  if (!secretUsable(secret)) return { ok: false, code: "ADMIN_RPC_NOT_CONFIGURED" };
  if (typeof token !== "string" || token.length > 2048) return { ok: false, code: "TOKEN_INVALID" };
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return { ok: false, code: "TOKEN_INVALID" };
  const sig = fromB64Url(parts[2]!);
  if (!sig) return { ok: false, code: "TOKEN_INVALID" };
  const expected = await hmac(secret, `${parts[0]}.${parts[1]}`);
  if (!constantTimeEqual(sig, expected)) return { ok: false, code: "TOKEN_INVALID" };

  const body = fromB64Url(parts[1]!);
  let claims: ActorClaims | null = null;
  try {
    claims = body ? parseClaims(JSON.parse(new TextDecoder().decode(body))) : null;
  } catch {
    claims = null;
  }
  if (!claims) return { ok: false, code: "TOKEN_INVALID" };
  if (claims.exp - claims.iat > TOKEN_MAX_LIFETIME_MS || claims.exp <= claims.iat) return { ok: false, code: "TOKEN_INVALID" };
  if (claims.iat > expect.now + MAX_SKEW_MS || claims.exp <= expect.now) return { ok: false, code: "TOKEN_EXPIRED" };
  if (claims.act !== expect.act || claims.tgt !== expect.tgt) return { ok: false, code: "TOKEN_WRONG_ACTION" };
  return { ok: true, claims };
};

/** One atomic batch: prune expired nonces, insert this one. True the first time, false on replay. */
export const burnNonce = async (db: AppDB, nonce: string, expiresAt: number, now: number): Promise<boolean> => {
  const d1 = raw(db);
  const [, inserted] = await d1.batch([
    d1.prepare("DELETE FROM admin_rpc_nonces WHERE expires_at < ?1").bind(now),
    d1
      .prepare("INSERT INTO admin_rpc_nonces (nonce, expires_at) VALUES (?1, ?2) ON CONFLICT (nonce) DO NOTHING RETURNING nonce")
      .bind(nonce, expiresAt),
  ]);
  return (inserted?.results?.length ?? 0) > 0;
};

/** verify + burn nonce -> Actor. Every mutating AdminOps method goes through this. */
export const authorizeActor = async (
  db: AppDB,
  secret: string | undefined | null,
  token: unknown,
  expect: { act: string; tgt: string; now: number },
): Promise<{ ok: true; actor: Actor } | { ok: false; code: TokenError }> => {
  const v = await verifyActorToken(secret, token, expect);
  if (!v.ok) return v;
  if (!(await burnNonce(db, v.claims.nonce, v.claims.exp, expect.now))) return { ok: false, code: "TOKEN_REPLAYED" };
  return { ok: true, actor: { adminId: v.claims.sub, name: v.claims.name, role: v.claims.role } };
};

export const TOKEN_ERROR_MESSAGES: Record<TokenError, string> = {
  ADMIN_RPC_NOT_CONFIGURED: "ADMIN_RPC_SIGNING_SECRET is not set (or too short) on Worker mirra-api. Admin writes are refused.",
  TOKEN_INVALID: "Admin signature invalid. Check ADMIN_RPC_SIGNING_SECRET is the same on both Workers.",
  TOKEN_EXPIRED: "Admin signature expired. Try again.",
  TOKEN_WRONG_ACTION: "Admin signature does not match this action.",
  TOKEN_REPLAYED: "This admin request was already used. Try again.",
};
