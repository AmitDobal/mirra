# Mirra — Sign in with Apple (AMI-217)

App Store Review Guideline 4.8: an app that offers Google sign-in must also offer Sign in with Apple.
Mirra uses the **native** flow only (no Apple web redirect):

1. iOS sheet (`expo-apple-authentication`) gets `SHA-256(rawNonce)` and returns `identityToken` + one-time `authorizationCode` (+ name/email on the **first** authorization only).
2. App calls Better Auth `signIn.social({ provider: "apple", idToken: { token, nonce: rawNonce, user } })` → `POST /api/auth/sign-in/social`.
3. Worker verifies the token (`apps/api/src/lib/apple-id-token.ts`): RS256 vs Apple JWKS, `iss = https://appleid.apple.com`, `aud ∈ {bundle id, Services ID}`, `exp` (+30 s skew), max age 1 h, **nonce required** (claim = raw or SHA-256 of raw).
4. Better Auth creates/links the user exactly like Google (`users`, `accounts` with `provider_id = apple`, `account_id = sub`, same session + `set-auth-token` bearer). Same verified email as an existing Google user → linked to that user.
5. App posts `authorizationCode` to `POST /v1/me/apple-token`; Worker exchanges it at `https://appleid.apple.com/auth/token` and stores the refresh token on the Apple `accounts` row.
6. `DELETE /v1/me` revokes that token at `https://appleid.apple.com/auth/revoke` before deleting rows (best effort; failures are logged, deletion still completes).

Apple stays **off** until all four secrets are set: `/api/auth/providers` returns `apple: false`, the app hides the button, Google is unchanged.

## Apple Developer setup (owner)

Account: Apple Developer Program team that owns `ai.mirra.app`.

1. **App ID** — Certificates, Identifiers & Profiles → Identifiers → `ai.mirra.app` → enable **Sign in with Apple** (Enable as a primary App ID) → Save. Regenerate provisioning profiles (EAS does this on the next build).
2. **Key** — Keys → **+** → name `Mirra Sign in with Apple` → tick **Sign in with Apple** → Configure → primary App ID `ai.mirra.app` → Continue → Register → **Download the `.p8` once** (cannot re-download). Note the **Key ID** (10 chars).
3. **Team ID** — top-right of the developer portal (10 chars).
4. **Services ID** (web audience; required by our config even though the app uses the native flow) — Identifiers → **+** → Services IDs → identifier `ai.mirra.app.web`, description `Mirra Web` → Register → open it → enable Sign in with Apple → Configure → primary App ID `ai.mirra.app`, domain `mirra-api.amit-dobalwork.workers.dev`, return URL `https://mirra-api.amit-dobalwork.workers.dev/api/auth/callback/apple` → Save.
5. **App Store Connect** — nothing extra; the capability comes from the App ID + `ios.usesAppleSignIn: true` in `apps/mobile/app.json`.

## Worker secrets (never commit)

Run from `apps/api` against Worker `mirra-api`:

```bash
npx wrangler secret put APPLE_CLIENT_ID      # Services ID, e.g. ai.mirra.app.web
npx wrangler secret put APPLE_TEAM_ID        # 10-char Team ID
npx wrangler secret put APPLE_KEY_ID         # 10-char Key ID of the .p8
npx wrangler secret put APPLE_PRIVATE_KEY < AuthKey_XXXXXXXXXX.p8   # full PEM incl. BEGIN/END lines
# optional; default ai.mirra.app
npx wrangler secret put APPLE_APP_BUNDLE_ID
```

Local: same keys in gitignored `apps/api/.dev.vars` (`APPLE_PRIVATE_KEY` may use literal `\n` for newlines).

## Mobile build

`expo-apple-authentication` is a **new native module** → needs a new EAS build (not an OTA). An OTA landing on an older binary is safe: `lib/auth/apple-native.ts` probes the native module and the button stays hidden. The button is also hidden in **Expo Go** (tokens there have `aud = host.exp.Exponent`, which the Worker rejects) and on Android/web.

## Prove

```bash
curl -sS https://mirra-api.amit-dobalwork.workers.dev/api/auth/providers
# expect {"google":true,"apple":true} after secrets are set
npm run test:apple -w @mirra/api     # offline: verifier, linking, adapter, revoke
```

On a dev/TestFlight build: Continue with Apple → Face ID → onboarding (new) or Today (returning). Then You → Delete account → Apple ID Settings → Sign in with Apple → Mirra disappears (token revoked).

## Edge cases (what can break)

| Case | Behaviour |
| --- | --- |
| Same email via Google and Apple | One user, two `accounts` rows (Better Auth linking; Apple trusted, Google default) |
| Hide My Email (private relay) | Relay address stored as the email; separate user from any Google account (Apple hides the real address) |
| Name missing on second sign-in | Apple only sends it once; stored name kept (no override on sign-in) |
| Expired / wrong audience / bad or missing nonce / forged | 401, no user created |
| Apple not configured | `apple: false`, button hidden, Apple sign-in refused, Google unchanged |
| Deleted user signs in again | Token was revoked → Apple resends name; new user → onboarding |
| Code exchange fails | Sign-in still succeeds; `stored: false`; deletion logs `revoke_skipped` |
| Apple revoke endpoint down at deletion | Logged `revoke_failed`; deletion completes |

## Admin parity (separate seat — `../mirra-web/apps/admin`)

User detail should show: linked providers (`accounts.provider_id`: google / apple), whether the email is an Apple relay (`@privaterelay.appleid.com`), and whether an Apple refresh token is stored (revocable on delete). Never show token values.

## Follow-ups

- Encrypt OAuth tokens at rest (Better Auth `account.encryptOAuthTokens`) — applies to Google too.
- Apple server-to-server notifications (consent revoked / email changed) endpoint.
