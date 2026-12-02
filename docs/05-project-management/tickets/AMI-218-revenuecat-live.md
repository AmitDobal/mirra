# AMI-218 — RevenueCat live: SDK, webhook, entitlement sync (App Store blocker)

**Go-live P0** · **Depends:** App Store Connect subscription products + RevenueCat project (owner) · Rule: payments via webhook only, never grant Pro from the client.

## Gap today
`react-native-purchases` is not in `apps/mobile/package.json` (only a `.d.ts` shim; the RC adapter falls back to the stub). The API has no RevenueCat webhook route, so nothing writes the entitlement rows `getEntitlementTier` reads.

## Scope
1. Mobile: install `react-native-purchases` (native dep → EAS build); RC adapter configures with `EXPO_PUBLIC_REVENUECAT_API_KEY`, `logIn(userId)` after auth, `logOut` on sign-out; offerings drive the paywall prices (no hardcoded prices); restore works. Stub stays for Expo Go / tests via the factory.
2. API: `POST /v1/webhooks/revenuecat` — verify `Authorization` bearer against `REVENUECAT_WEBHOOK_SECRET`, idempotent on `event.id`, map INITIAL_PURCHASE / RENEWAL / PRODUCT_CHANGE / CANCELLATION / UNCANCELLATION / BILLING_ISSUE / EXPIRATION / TRANSFER to the entitlement state (active / trial / grace / expired) for `app_user_id`. Additive migration if a column or event table is needed. Optional reconcile via RC REST `GET /subscribers/{id}` behind a port.
3. Mobile reads Pro from the API (`/v1/me` or credits endpoint), not from the client SDK alone.
4. Admin parity: subscription state, last RC event, and a manual "re-sync from RevenueCat" action in `../mirra-web/apps/admin` (AdminOps RPC).

## Acceptance criteria
- Webhook tests: bad secret 401, duplicate event no-op, each event type → expected state, unknown user logged not crashed.
- Sandbox purchase on a TestFlight build grants Pro within one webhook; restore on a fresh install restores Pro.
- Credits: Pro monthly credit allowance applies once entitlement is active.
- Runbook `docs/09-runbooks/mirra-revenuecat.md`: App Store Connect products, RC entitlement `pro`, offering, webhook URL + secret, sandbox testers.
