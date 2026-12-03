# Mirra — go-live checklist (2026-12-03)

Where we are: all code for the first App Store release is on `main` (round 3 onboarding v3 + Volt, round 4 visual-first screens AMI-202..214, go-live work AMI-216..221). Nothing below is deployed yet: production still runs the AMI-199 hotfix Worker (`fcd1098e`) and the Expo Go day-test OTA. Web: `/Users/vasusethia/Documents/projects/mirra-web` (marketing site + admin console), not deployed.

Owner = Amit. Steps marked **(owner)** need an account, money, a secret or a decision; the rest an agent can run once the owner says go.

## P0 — must be done before App Review

### Security
- [ ] **Turn off the dev user header in production.** `apps/api/wrangler.jsonc` ships `ALLOW_DEV_USER_HEADER: "true"` for the day-test: anyone who sends `x-mirra-user-id` can act as that user. Before review: set `MIRRA_ENV=production` and `ALLOW_DEV_USER_HEADER=false` (or a separate production env block), redeploy. The Expo Go day-test stops working after this (expected).
- [ ] Never set `EXPO_PUBLIC_ALLOW_DEV_AUTH` in the EAS `production` environment.

### Apple account (owner)
- [ ] Finish Apple Developer **Organization** enrollment with the D-U-N-S number; accept the Paid Apps agreement; add banking and tax.
- [ ] App ID `ai.mirra.app` with capabilities: Sign in with Apple, In-App Purchase.
- [ ] App Store Connect app record → fill `ascAppId` and `appleTeamId` in `apps/mobile/eas.json` (`SET_ME_…` today; `eas submit` fails until then).
- Runbook: `docs/09-runbooks/app-store-submission.md`.

### Sign in with Apple (AMI-217) (owner)
- [ ] `.p8` key + Services ID (`ai.mirra.app.web`); `wrangler secret put` `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`. Button stays hidden until these exist. Runbook: `docs/09-runbooks/mirra-apple-signin.md`.

### Subscriptions (AMI-218, AMI-220) (owner)
- [ ] App Store Connect subscription group: `mirra_pro_annual` ($79.99/yr, 7-day free trial intro offer) and `mirra_pro_monthly` ($12.99/mo, no trial). Sandbox testers (one new, one lapsed).
- [ ] RevenueCat: entitlement `pro`, offering `default` with `$rc_annual` + `$rc_monthly`; webhook → `https://<api>/v1/webhooks/revenuecat` (sandbox + production).
- [ ] `wrangler secret put REVENUECAT_WEBHOOK_SECRET` and `REVENUECAT_SECRET_API_KEY`.
- [ ] Keep sandbox events applied in production until App Review passes (reviewers buy in sandbox). Runbook: `docs/09-runbooks/mirra-revenuecat.md`.

### Backend deploy (agent, after owner approval)
1. ~~D1 backup~~ done 2026-12-03 (`mirra-backups/mirra-db-2026-12-03-pre-r4.sql`).
2. ~~Remote migrations 0022–0024~~ applied 2026-12-03; Worker `ec39aeaa` deployed from `d7c755a` (rollback `fcd1098e`). Round 5: migration 0025 applied and Worker `5354890b` deployed from `c529a2b` (rollback `ec39aeaa`). Round 6: migration 0026 applied and Worker `b91536ed` deployed from `30dab9c` (rollback `5354890b`). Redeploy after the secrets and production vars below.
3. `ADMIN_RPC_SIGNING_SECRET` on `mirra-api` (same value as on `mirra-admin`).
4. Production vars from the Security section.
5. `wrangler deploy` from a clean, pushed `main`. Smoke `/api/auth/ok`, `/v1/me`, webhook 401 without secret.
6. Pending since 2026-11-06: banned-meal data fix `--apply` (dry run found 3 planned beef meals across 2 users; backup exists). Needs the owner's yes.

### iOS build (agent, after the above)
- [ ] EAS `production` environment: `EXPO_PUBLIC_API_BASE_URL`, `EXPO_PUBLIC_REVENUECAT_API_KEY`, `EXPO_PUBLIC_REVENUECAT_ENABLED=true`, `EXPO_PUBLIC_SITE_URL` (once the site domain is live).
- [ ] `eas build --profile production --platform ios` (new native deps: react-native-purchases, expo-apple-authentication → a new binary is required; OTA alone cannot ship this release).
- [ ] TestFlight internal: onboarding → paywall sandbox purchase → Pro, restore on fresh install, Apple + Google sign-in, delete account, meal scan, live workout.
- [ ] `eas submit`. Review notes: Google demo account (owner creates), how to reach the paywall, sandbox purchase note.

### Store listing (owner + agent)
- [ ] Privacy policy, terms, support and account-deletion URLs on the live marketing site (the app falls back to adtechservices.in until `EXPO_PUBLIC_SITE_URL` is set; that fallback has no support page).
- [ ] Privacy policy adds a Sign in with Apple line.
- [ ] App Privacy questionnaire from `ios.privacyManifests` + the policy; age rating; screenshots 6.9" and 6.5"; description, keywords.

## P1 — launch week

- [ ] Domain for the site and admin (owner) → deploy `mirra-site` and `mirra-admin` Workers (runbook in `mirra-web/README.md`): admin D1 `mirra-admin-db`, `pnpm gen-secrets`, `ADMIN_EMAILS`, `create-admin --remote --role owner`, `NEXT_PUBLIC_SITE_URL`, `ADMIN_URL`. Deploy `mirra-api` before the admin.
- [ ] Re-run `sync:schema` in `mirra-web/apps/admin` against `main`.
- [ ] `SUPPORT_EMAIL`, `APP_STORE_URL`, `APP_LIVE` in `mirra-web/apps/site/src/lib/site.ts`; governing law in the terms (marked TODO).
- [ ] Better Auth OAuth token encryption (Apple/Google refresh tokens are stored in plain text, like Google's already were).

## Known follow-ups (not blockers)

See `docs/05-project-management/smoke/r4-sweep.md` for the device findings from the AMI-215 sweep. Open product calls: bodyweight lifts show "+ kg added" stepper; the live workout session is not persisted across an app crash; Volt celebrate clip skipped on Rank; goal rings show "Last 28 days" (no weekly data); trial copy hidden when RevenueCat eligibility is unknown (Android, Expo Go).
