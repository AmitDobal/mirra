# Runbook — RevenueCat (AMI-218)

Pro is granted **only by the API**, from RevenueCat webhooks (and server-side REST re-sync).
The app never sends a Pro status. Mobile reads Pro from `GET /v1/me`.

```
App Store purchase → RevenueCat → POST /v1/webhooks/revenuecat → D1 entitlements → /v1/me, /v1/credits
                                  ↑ server REST GET /v1/subscribers/{id} (re-sync, transfer, post-purchase nudge)
```

API: `https://mirra-api.amit-dobalwork.workers.dev` (swap for the prod Worker URL when it changes).

## 1. App Store Connect

1. App → **Subscriptions** → create subscription group **Mirra Pro**.
2. Products in that group (same group = upgrade/downgrade works):
   - `mirra_pro_annual` — 1 year, $79.99, **Introductory offer: Free, 1 week** (paywall copy says "7 days free" only when `checkTrialOrIntroductoryPriceEligibility` returns eligible for this Apple ID; otherwise "Subscribe" and a paid legal line, AMI-220).
   - `mirra_pro_monthly` — 1 month, $12.99.
3. Fill localization + review screenshot for each product; submit them with the app build.
4. **App Store Server Notifications**: set the V2 URL to the one RevenueCat shows (Project → App → Apple App Store → "Apple Server to Server notification URL"), both Production and Sandbox.
5. **In-App Purchase key** (Users and Access → Integrations → In-App Purchase): generate, download `.p8`, upload to RevenueCat (needed for StoreKit 2).
6. Users and Access → **Sandbox Testers**: add 2–3 testers (fresh emails). On device: Settings → App Store → Sandbox Account.

## 2. RevenueCat project

1. Create project **Mirra**, add app **Apple App Store**, bundle id `ai.mirra.app` (check `app.json`), App Store Connect shared secret / In-App Purchase key.
2. Products → import `mirra_pro_annual`, `mirra_pro_monthly`.
3. Entitlements → create **`pro`** (identifier must be exactly `pro`, or set `REVENUECAT_ENTITLEMENT_ID`). Attach both products.
4. Offerings → create **`default`**, mark it **Current**. Packages: `$rc_annual` → `mirra_pro_annual`, `$rc_monthly` → `mirra_pro_monthly`. The paywall reads prices from the current offering; copy prices are only the fallback.
5. Project settings → **Transfer behavior**: keep "Transfer to new App User ID" (default). A restore under a different Mirra login sends `TRANSFER`; the API moves Pro to the new account and expires the old one.
6. API keys:
   - Public **Apple SDK key** (`appl_…`) → mobile `EXPO_PUBLIC_REVENUECAT_API_KEY`.
   - **Secret key v1** (`sk_…`) → Worker `REVENUECAT_SECRET_API_KEY` (re-sync / transfer). Never in the app or git.

## 3. Webhook

1. Generate a secret: `openssl rand -hex 32`.
2. Worker: `cd apps/api && npx wrangler secret put REVENUECAT_WEBHOOK_SECRET` (paste it).
   Also: `npx wrangler secret put REVENUECAT_SECRET_API_KEY` (the `sk_…` key).
3. RevenueCat → Integrations → **Webhooks** → add:
   - URL: `https://<worker>/v1/webhooks/revenuecat`
   - Authorization header value: `Bearer <secret>` (the API also accepts the raw secret).
   - Environment: **Both production and sandbox** (App Review buys with sandbox accounts on the production build).
4. Apply the D1 migration before the first event: `npm run db:migrate:remote -w @mirra/api` (adds `0023_revenuecat_events`).
5. RevenueCat → webhook → **Send test event**: expect HTTP 200 `{"outcome":"ignored"}` (TEST events are logged, not applied).

Optional Worker vars: `REVENUECAT_ENTITLEMENT_ID` (default `pro`), `REVENUECAT_IGNORE_SANDBOX=true` (drop sandbox events; **do not** set before App Review is done).

## 4. Mobile build

1. `react-native-purchases` is a native module: it needs a **new EAS build**. An OTA update to an older binary cannot buy (adapter returns `not_configured`; paywall shows the error).
2. EAS environment variables (preview + production):
   - `EXPO_PUBLIC_REVENUECAT_API_KEY=appl_…`
   - `EXPO_PUBLIC_REVENUECAT_ENABLED=true`
3. Expo Go and unit tests always use the stub (never grants Pro).
4. Identity: after Google / Apple sign-in the app calls `Purchases.logIn(<Mirra user id>)`; sign-out calls `logOut`. Purchases are blocked until logIn succeeds, so webhooks always carry the Mirra id.

## 5. Sandbox test (TestFlight)

1. Fresh install → sign in → paywall shows store prices (not "$79.99" copy if the store price differs).
2. Buy annual with a sandbox tester. Within one webhook (seconds) `GET /v1/me` → `entitlement.status: "trial"` (intro offer) and `/v1/credits` → `tier: "pro"`, `granted: 400`.
3. Delete app, reinstall, sign in with the same account → **Restore** → Pro.
3a. AMI-220: after the sandbox subscription expires, open the paywall again with the same sandbox Apple ID → annual shows no "7 days free", CTA "Subscribe", legal line "$79.99 per year. Auto-renews…". A fresh sandbox tester sees the trial copy.
4. Sandbox renewals are accelerated (1 year ≈ 1 hour, 1 week ≈ 3 minutes); expect `RENEWAL` rows, then `EXPIRATION` after 6 renewals.
5. Check rows: `npx wrangler d1 execute mirra-db --remote --command "SELECT id,type,outcome,environment FROM payment_events ORDER BY created_at DESC LIMIT 10"`.

## Event → state

| RevenueCat event | Mirra `entitlements.status` |
| --- | --- |
| INITIAL_PURCHASE, RENEWAL, PRODUCT_CHANGE, UNCANCELLATION | `trial` (period TRIAL) or `active`; `expires_at` = expiration |
| CANCELLATION, SUBSCRIPTION_PAUSED | stays `trial`/`active` until expiry, `will_renew=0`; refund (expiry in the past) → `expired` |
| BILLING_ISSUE | `grace` until grace end; no grace period → `expired` at expiry |
| EXPIRATION | `expired` |
| TRANSFER | receiving account gets the row (then REST re-sync); old account `expired` |
| TEST, other types, other entitlement | logged `ignored` |

Pro = `trial | active | grace` with `expires_at` in the future. A missed `EXPIRATION` still drops Pro at `expires_at`.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| RevenueCat shows 401 | Secret mismatch or `REVENUECAT_WEBHOOK_SECRET` unset (Worker log `[revenuecat] REVENUECAT_WEBHOOK_SECRET is not set`) |
| `outcome: unknown_user` | Purchase made before `logIn` (anonymous id) or user deleted. Admin re-sync, or the app's post-purchase sync, fixes it |
| `outcome: stale` | Out-of-order delivery; a newer event already applied. Expected |
| Paid but not Pro | `payment_events` for the user; then admin **Re-sync from RevenueCat** (needs `REVENUECAT_SECRET_API_KEY`) |
