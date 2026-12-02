# Runbook — First App Store submission (AMI-221)

Bundle id `ai.mirra.app` · Expo project `amitdobal141/mirra` · EAS profile `production` (channel `production`, environment `production`).
Prerequisites in code: AMI-217 (Sign in with Apple), AMI-218 (RevenueCat), AMI-221 (this release config).
Related: `mirra-apple-signin.md`, `mirra-revenuecat.md`, `ios-day-test.md`.

## 0. What the build already declares (AMI-221)

Source: `apps/mobile/app.json` (resolve with `cd apps/mobile && npx expo config --type introspect`).

| Key | Value |
| --- | --- |
| `version` / `CFBundleShortVersionString` | `1.0.0` (build number is owned by EAS: `appVersionSource: remote` + `autoIncrement`) |
| `runtimeVersion` | `{ "policy": "appVersion" }` → runtime `1.0.0` |
| `ITSAppUsesNonExemptEncryption` | `false` (`ios.config.usesNonExemptEncryption`) |
| `NSCameraUsageDescription` | meal photos for calorie/macro estimate; check-in, progress and mirror photos |
| `NSPhotoLibraryUsageDescription` | pick a meal, progress, check-in or mirror photo |
| `NSMicrophoneUsageDescription` | states Mirra never records. Present only because `expo-audio` (voice cues) links recording APIs; without it, upload can fail with ITMS-90683 |
| `UIBackgroundModes` | none (`expo-audio` background playback off) |
| Entitlement | `com.apple.developer.applesignin: [Default]` |
| `PrivacyInfo.xcprivacy` | `NSPrivacyTracking false`, no tracking domains, reasons below, collected types below |

Required-reason APIs declared by the app: UserDefaults `CA92.1`, FileTimestamp `C617.1`, SystemBootTime `35F9.1`, DiskSpace `E174.1`.
Pod manifests (React Native, expo-file-system, expo-constants, RevenueCat, …) are merged in at `pod install` (`apple.privacyManifestAggregationEnabled` is on by default), so their own reasons (e.g. expo-file-system `0A2A.1`, `3B52.1`, `85F4.1`) are not repeated in `app.json`.

No notifications, location, contacts, HealthKit, tracking (ATT) or ad SDKs: none are requested, so none are declared.

## 1. Apple Developer Program — Organization

1. developer.apple.com/programs/enroll → **Organization**. Have ready: D-U-N-S number (in hand), legal entity name exactly as in D-U-N-S (operator: AD Tech Services), entity website, work email on that domain if possible, and authority to bind the entity. Fee US$99/year. Apple may phone to verify.
2. After approval: note the **Team ID** (Membership details, 10 chars).
3. If `ai.mirra.app`, the Sign in with Apple key or the Services ID were made on a personal team, recreate them on the organization team (`mirra-apple-signin.md` steps 1–4) and update the Worker secrets `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`, `APPLE_CLIENT_ID`. A bundle id cannot exist on two teams: transfer the app or free the id first.
4. Agreements, Tax, and Banking (App Store Connect → Business): accept the **Paid Apps** agreement and add bank + tax forms. Subscriptions cannot be sold or sandbox-tested reliably until this is active.

## 2. Identifier and capabilities

Certificates, Identifiers & Profiles → Identifiers → `ai.mirra.app`:

- **Sign in with Apple**: on (primary App ID).
- **In-App Purchase**: on (default for every explicit App ID).
- Nothing else (no Push Notifications, no HealthKit, no Associated Domains).

EAS creates the distribution certificate and App Store provisioning profile on the first `eas build` (log in with an Admin/App Manager Apple ID of the org team). Re-run after changing capabilities.

## 3. App Store Connect app record

My Apps → **+ New App**: platform iOS, name **Mirra** (or the closest available), primary language English (U.S.), bundle id `ai.mirra.app`, SKU `mirra-ios`, full access.

Then:

- App Information → copy **Apple ID** (numeric) → `apps/mobile/eas.json` `submit.production.ios.ascAppId`. Team ID → `appleTeamId`. Both are `SET_ME_…` placeholders today, so `eas submit` fails until they are set (on purpose).
- Category: Health & Fitness (secondary: Lifestyle).
- Privacy Policy URL: `<site>/privacy`. Support URL: `<site>/support` (marketing site; the operator site has no support page). Marketing URL optional.
- Subscriptions: group **Mirra Pro** with `mirra_pro_annual` (1-week free intro) and `mirra_pro_monthly` (`mirra-revenuecat.md` §1). Attach both to the first version ("In-App Purchases and Subscriptions" section of the version page).
- Pricing: app is Free (revenue is the subscription). Availability: United States first.

## 4. App Privacy questionnaire

Answer **Yes, we collect data**. Every type below: **Linked to the user: Yes · Used for tracking: No · Purpose: App Functionality** only. This matches `ios.privacyManifests` in `app.json` and the policy at `mirra-web/apps/site/src/app/privacy/page.tsx`.

| ASC category → type | What it is in Mirra |
| --- | --- |
| Contact Info → Name | name from Google / Apple sign-in |
| Contact Info → Email Address | sign-in email (incl. Apple private relay) |
| Health & Fitness → Health | weight, height, goal weight, pace, meal / nutrition logs |
| Health & Fitness → Fitness | workouts, sets, reps, load |
| User Content → Photos or Videos | meal photos, optional mirror selfie, progress / check-in photos |
| User Content → Other User Content | coach chat messages |
| Identifiers → User ID | Mirra account id (also the RevenueCat app user id) |
| Purchases → Purchase History | subscription / trial status via Apple + RevenueCat |
| Usage Data → Product Interaction | AI usage counts for credit limits |
| Other Data → Other Data Types | age, sex, timezone, goals, training and diet preferences, equipment, coach voice |

**Not collected:** location, contacts, browsing / search history, financial info (Apple handles payment), sensitive info, diagnostics (no crash or analytics SDK), advertising data. Tracking: **No**.

Keep these in sync: if a crash reporter, analytics or push is added later, update `app.json` `privacyManifests`, this table and the policy in the same PR.

Policy gap to fix before submit (mirra-web seat): the policy's Account line names Google only. Add Sign in with Apple (name, email or relay email).

## 5. Age rating

Fill the questionnaire honestly: no violence, sexual content, gambling, or profanity. Answer **yes** to health / wellness topics: nutrition, weight goals, training. The AI coach text replies are generated content limited to fitness. The privacy policy and terms say 18+. If App Store Connect offers a higher-rating override, set it to the 18+ tier to match. Otherwise keep the computed rating and rely on the terms. Never pick a "Made for Kids" category.

## 6. Screenshots and metadata

- iPhone **6.9"**: 1320 × 2868 portrait (1290 × 2796 also accepted). iPhone **6.5"**: 1284 × 2778 portrait (1242 × 2688 also accepted). 3–10 per size. iPad: not needed (`supportsTablet: false`).
- Capture from a TestFlight build on real data. Do not take them from Expo Go, because Dev Tester labels show there. Suggested set: Today, Exercise week, meal snap result, check-in, progress compare, coach chat, paywall.
- Subscription review screenshot: the paywall (S72).
- Description must name the auto-renewing subscription, price, trial length and the cancel path. Also link Terms (EULA) and Privacy in the description or the custom EULA field. Guideline 3.1.2 requires both, and the paywall already links them through `src/lib/config/links.ts`.

## 7. Environment before the production build

EAS environment `production` is empty today (`npx eas-cli env:list production`). Set, from `apps/mobile`:

```bash
npx eas-cli env:create --environment production --name EXPO_PUBLIC_API_BASE_URL --value https://<prod-worker> --visibility plaintext
npx eas-cli env:create --environment production --name EXPO_PUBLIC_REVENUECAT_API_KEY --value appl_xxx --visibility plaintext   # public SDK key
npx eas-cli env:create --environment production --name EXPO_PUBLIC_REVENUECAT_ENABLED --value true --visibility plaintext
# Only once the marketing domain serves /privacy, /terms, /support:
npx eas-cli env:create --environment production --name EXPO_PUBLIC_SITE_URL --value https://<domain> --visibility plaintext
```

Never set `EXPO_PUBLIC_ALLOW_DEV_AUTH` or `EXPO_PUBLIC_MIRRA_USER_ID` in `production`. Those are preview / day-test only.
Unset `EXPO_PUBLIC_API_BASE_URL` falls back to `extra.apiBaseUrl` in `app.json` (the current workers.dev URL). Unset `EXPO_PUBLIC_SITE_URL` falls back to `https://adtechservices.in/privacy` and `/terms`.

Worker, before review: `ALLOW_DEV_USER_HEADER` off and `MIRRA_ENV=production` (`ios-day-test.md` → Limits). Apple secrets set (`/api/auth/providers` → `apple: true`). RevenueCat webhook + secrets live, environment **both** sandbox and production. `REVENUECAT_IGNORE_SANDBOX` must stay unset, because App Review buys with sandbox accounts.

## 8. Build and submit

From `apps/mobile`, on a clean `main` (rule 92):

```bash
npx eas-cli build --profile production --platform ios     # store distribution, build number auto-incremented
npx eas-cli submit --profile production --platform ios --latest
```

`eas submit` uploads to App Store Connect / TestFlight. It can create an App Store Connect API key on first run; let it, or pass one with `--asc-api-key-*`.

Export compliance: no prompt per build, because `ITSAppUsesNonExemptEncryption = false`. Mirra only uses HTTPS / OS-provided crypto, which is exempt. Do not upload export documentation.

## 9. TestFlight first

1. TestFlight → Internal Testing → group **Team**, add the owner and testers. Internal builds need no beta review.
2. Run the smoke pass on device: fresh install → onboarding → Sign in with Apple **and** Google → paywall shows store prices → sandbox purchase of annual (trial) → tabs open → `/v1/me` shows `trial` → camera and photo prompts show the new purpose strings (meal snap, check-in, progress, mirror) → voice cue plays → You → Privacy / Terms open → Restore on a reinstall → Delete account.
3. Fix → new build (autoIncrement) → repeat. Only then submit the version for review.

## 10. Review notes (App Review Information)

Paste and adapt:

> Mirra is an AI personal trainer. Access is a subscription (Mirra Pro) with a 7-day free trial on the annual plan.
> Sign in: use **Sign in with Apple** with your own Apple ID, or the demo Google account below.
> Flow: Continue → short onboarding quiz (about 2 minutes) → plan reveal → sign in → paywall. Start the free trial with your sandbox account; the app then opens on Today.
> Restore Purchases is on the paywall. Manage / cancel: You tab → Manage subscription. Delete account: You tab → Delete account (deletes server data; Apple token revoked).
> Camera / photos are used only when you tap meal snap, check-in, progress or mirror photo. Mirra never records audio. Meal estimates, plans and coach replies are AI-generated and not medical advice.

- **Demo account:** create a dedicated Google account (no 2-step verification, no recovery prompts). Leave it **without** Pro so the reviewer reaches the paywall. Put its email + password in the Sign-in fields. The Dev Tester button is hidden in store builds (`EXPO_PUBLIC_ALLOW_DEV_AUTH` unset), so do not mention it.
- Contact: owner name, phone, email.

## 11. OTA updates vs new builds

`runtimeVersion.policy = appVersion`: an EAS Update only reaches binaries whose `version` matches the version in `app.json` when the update was published.

| Change | Ship as |
| --- | --- |
| JS / TS, copy, images, styles, API URL via env | **OTA**: `npx eas-cli update --channel production --environment production --platform ios --message "…"`. Keep `version` unchanged |
| New or upgraded native module (e.g. `react-native-purchases`, `expo-apple-authentication`), Expo SDK bump, any `app.json` change under `ios`, `plugins`, permissions, entitlements, privacy manifest, icon / splash | **New build**: bump `version` (`1.0.0` → `1.0.1`), `eas build --profile production`, submit. OTAs published after the bump only reach the new binary; `1.0.0` installs keep their last `1.0.0` update |
| App Store resubmission after rejection | New build, same `version` is fine (build number auto-increments) |

Rule of thumb: if you are unsure whether a change touches native code, bump `version` and build. An OTA that calls a missing native module crashes or silently disables features. Purchases fall back to `not_configured`, and the Apple button hides.

Expo Go day-test is unchanged. `npm run update:day-test -w @mirra/mobile` sets `MIRRA_EXPO_GO=1`, which switches `app.config.ts` back to the `sdkVersion` runtime (`exposdk:58.0.0`) that Expo Go requires. A manual `eas update` for Expo Go must set the same variable.

## 12. Links

`apps/mobile/src/lib/config/links.ts` is the only place for privacy / terms / support URLs. Change the domain with `EXPO_PUBLIC_SITE_URL` (EAS env), then ship it as an OTA (JS-only).
