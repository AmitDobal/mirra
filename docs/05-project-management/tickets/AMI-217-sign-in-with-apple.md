# AMI-217 — Sign in with Apple (App Store blocker)

**Go-live P0** · **Depends:** none · App Store Review Guideline 4.8: an app that offers Google sign-in must also offer Sign in with Apple (or an equivalent privacy login).

## Scope
1. API (`apps/api/src/lib/auth.ts`): add Better Auth `apple` social provider next to Google, enabled only when `APPLE_CLIENT_ID` / `APPLE_TEAM_ID` / `APPLE_KEY_ID` / `APPLE_PRIVATE_KEY` are set. Native flow: mobile sends the Apple `identityToken` (+ nonce) to the API, which verifies it against Apple JWKS and links or creates the user exactly like the Google path (same `users` / `accounts` rows, same session shape). Handle Apple's private relay email and the name that is only sent on first sign-in.
2. Mobile: `expo-apple-authentication` (new native dep → needs an EAS build, not OTA), Apple button shown on iOS above Google on the auth screen and anywhere Google is offered, Stitch/Apple HIG button style, `usesAppleSignIn: true` in `app.json`.
3. Account deletion: when an Apple-linked user deletes their account, revoke the Apple token (Apple requirement since 2022).
4. Admin parity: admin user detail shows the linked provider (`../mirra-web/apps/admin`).

## Acceptance criteria
- New user via Apple → onboarding → Today; returning Apple user → Today; same email via Google and Apple links to one user (no duplicate).
- Apple not configured → button hidden, Google path unchanged.
- Unit tests for token verification (valid, expired, wrong audience, bad nonce) and account linking; `npm run typecheck`; existing auth tests pass.
- Docs: `docs/09-runbooks/mirra-apple-signin.md` (Apple Developer: Services ID / key setup, secrets via `wrangler secret put`).
