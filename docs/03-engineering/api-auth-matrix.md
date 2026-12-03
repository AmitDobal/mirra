# API auth matrix (Mirra)

Source of truth for public vs private routes, free vs Pro, and day-test header rules.

## Session auth

| Mechanism | When | Notes |
| --- | --- | --- |
| Better Auth session (cookie / `Authorization: Bearer`) | Always preferred | Google OAuth + Expo cookie bridge. Never remove. |
| `x-mirra-user-id` / `x-user-id` | Day-test / local only | Upserts ephemeral `users` row. |

### Day-test header rules (fail-closed)

`ALLOW_DEV_USER_HEADER=true` enables the header **only when not production**.

Production markers (any one):

- `MIRRA_ENV=production`
- `APP_ENV=production`
- `ENVIRONMENT=production`

If any marker is `production`, the header and `POST /v1/dev/session` are **ignored / 401**, even if `ALLOW_DEV_USER_HEADER=true` was left on.

Day-test Worker today: `ALLOW_DEV_USER_HEADER=true`, no production marker. Real prod launch: set `MIRRA_ENV=production` and turn the flag off.

## Route access

| Class | Examples | Auth |
| --- | --- | --- |
| Public | `GET /health`, `GET /api/auth/ok`, Better Auth `/api/auth/*` | None |
| Dev-only | `POST /v1/dev/session`, credits-dev helpers | Dev header gate (fail-closed in prod) |
| Private | All other `/v1/*` | `requireAuth` (session or day-test header) |

`GET /api/auth/ok` returns `{ ok: true }` only (no Google config boolean).

## Free vs Pro (RBAC-lite)

Tiers come from RevenueCat-synced `entitlements` (`active` / `trial` / `grace` → Pro). No admin roles.

AMI-224 hard AI paywall: free users get **0 AI credits** and no AI. Every AI endpoint answers a
non-Pro account with **403 `pro_required`** (`paywall: true`). Full table: `ai-paywall.md`.

| Surface | Free | Pro |
| --- | --- | --- |
| `POST /v1/meal-plan/generate` (default, deterministic) | Yes | Yes |
| `POST /v1/meal-plan/generate` with `ai` / `force` | **403** | Yes (AI) |
| Meal swap (heuristic) | Yes | Yes |
| Meal rebalance | **403** | Yes |
| Coach advise / revise (plan chat) | **403** | Yes |
| Meals estimate (photo / describe) | **403** | Yes |
| `POST /v1/plans/generate` (default preview, no AI) | Yes | Yes |
| `POST /v1/plans/generate` with `personalize` | **403** | Yes (once per week) |
| `POST /v1/plans/rebuild/preview` + `apply` | **403** | Yes |
| Recipe generate / chef chat | **403** (GET recipe template still works) | Yes |
| `GET /v1/voice/cue/today` | text only | text; `?audio=1` cloud TTS |
| `POST /v1/check-ins` | saved, no AI coach line | + AI coach line |
| `GET /v1/check-ins?from&to&limit&cursor` | Yes | Yes |
| `/v1/templates` list / get / create / PUT / DELETE / duplicate / from-session (AMI-236) | Yes | Yes |
| `POST /v1/workouts/sessions { templateId }` | Yes | Yes |
| `POST /v1/templates/ai`, plan-chat `template_draft` | **403** | Yes (template_gen, 2 credits) |

AI spend still goes through the credits ledger (`withAiCredits`, shadow/enforce). Heuristic fallbacks stay free (no reserve settle).

## Related

- Middleware: `apps/api/src/middleware/auth.ts`, `apps/api/src/lib/runtime-env.ts`
- Pro helper: `apps/api/src/lib/entitlement.ts` (`requirePro` / `requireAiAccess`, 403 `pro_required`)
- Day-test runbook: `docs/09-runbooks/ios-day-test.md`
