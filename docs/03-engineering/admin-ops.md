# AdminOps RPC (AMI-216)

Writes from the admin console (`../mirra-web/apps/admin`, Worker `mirra-admin`) reach this API only
through the `AdminOps` `WorkerEntrypoint` (`apps/api/src/admin-ops/entrypoint.ts`, exported from
`src/index.ts`). The console reads product tables straight from D1 `mirra-db`; it never writes them.

```
mirra-admin  ──service binding MIRRA_API (entrypoint AdminOps)──▶  mirra-api
  signs each call (ADMIN_RPC_SIGNING_SECRET)                        verifies, enforces bounds, audits
```

## Security

- Every write carries `actor`: `v1.<claims>.<HMAC-SHA256>` signed with `ADMIN_RPC_SIGNING_SECRET`
  (same value on both Workers, >= 32 chars). Claims: admin id, email, role (`owner | support`), `act`
  (method), `tgt` (user id), 60 s lifetime, single-use nonce burned in `admin_rpc_nonces`.
  Code: `src/lib/admin-ops/actor-token.ts`; the console's signer is a copy (`apps/admin/src/server/ops-token.ts`).
- Secret unset or short: every write is refused (`ADMIN_RPC_NOT_CONFIGURED`). `health()` reports it.
- RPC is not reachable from the internet. Thrown errors return a generic message + log id.
- Each write appends an `audit_log` row (`admin.*`, meta = admin id, role, reason). Account deletion
  writes its row with `user_id` null so it outlives the account.

## Methods

| Method | Token `act` | Roles | Effect |
| --- | --- | --- | --- |
| `health()` | none | any | `{ signing, creditsMode, production, subscriptionSync, aiGate, templates, methods }` (AMI-224 `aiGate`: `{ mode: "pro_only", freeMonthlyGrant, proMonthlyGrant }`; AMI-236 `templates`: `{ maxPerUser }` from `TEMPLATES_MAX_PER_USER`) |
| `adjustCredits({ userId, delta, reason })` | `adjustCredits` | owner ±500, support ±100 per op | `ai_credit_periods.admin_bonus` + ledger row kind `admin`, current UTC month |
| `resetOnboarding({ userId, reason })` | `resetOnboarding` | owner, support | `profiles.onboarding_completed_at = null` |
| `setSuspended({ userId, suspended, reason })` | `suspendUser` / `unsuspendUser` | owner, support | `users.banned`; suspend deletes sessions |
| `deleteAccount({ userId, confirmUserId, reason })` | `deleteAccount` | owner | same service as `DELETE /v1/me` |
| `resyncSubscription({ userId, reason })` | `resyncSubscription` | owner, support | AMI-219: `SubscriptionReconciler` port pull (RevenueCat REST) → `entitlements` + `payment_events` row `RECONCILE`. Refuses `not_configured` (no `REVENUECAT_SECRET_API_KEY`) or `upstream_error` (RevenueCat down); neither writes |

Subscription and sign-in reads (status, product, expiry, auto-renew, environment, last 10 `payment_events`,
`unknown_user` events, linked `accounts` providers, Apple relay email, whether an Apple refresh token is
stored) are done by the console straight from D1 (`apps/admin/src/server/services/billing.ts`). Token
values are never selected, only `refresh_token IS NOT NULL`.

Bounds live in `src/lib/admin-ops/policy.ts` (the console mirrors them for display only):
admin credits per user per month <= 1000, never below 0 (removals take back admin credits only).

## Product changes

- Migration `0024_admin_ops.sql` (additive): `admin_rpc_nonces` table, `ai_credit_periods.admin_bonus`
  (default 0). `effectiveCap` and the enforce reserve guard add `admin_bonus` on top of the absolute
  monthly ceiling, so an admin grant is spendable even when grant + referral bonus hit the ceiling.
- Suspension: Better Auth exposes `users.banned` on `session.user` (`additionalFields`, `input: false`);
  `requireAuth` answers 403 `account_suspended` for banned users (session and dev-header paths).
  The app shows its generic error for now; a suspended-account screen is a follow-up.
- Deleting an account does not cancel an App Store subscription (Apple owns it).

## Ops

1. `npm run db:migrate:remote -w @mirra/api` (applies 0022).
2. `wrangler secret put ADMIN_RPC_SIGNING_SECRET` on `mirra-api` and the same value on `mirra-admin`.
3. Deploy `mirra-api` before `mirra-admin` (the binding needs the entrypoint).

Tests: `npm run test:admin-ops -w @mirra/api` (offline, in-memory D1; `assert-admin-ops.ts` +
`assert-admin-ops-subscription.ts`).
