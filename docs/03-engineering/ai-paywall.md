# Hard AI paywall (AMI-224)

Owner decision 2026-12-03: "AI must not be used blindly or automatically; only after users pay can
they use it." Free users get **0 AI credits**. Every endpoint that can spend on a paid model
(OpenAI via the AI ports, ElevenLabs via the speech port) needs a live Pro entitlement
(`trial | active | grace`, not past `expiresAt`, RevenueCat-webhook or server-sync granted).
Pro users keep the monthly credit pool, per-feature token caps and daily caps.

## Rule set

1. **Server decides.** The app can never unlock AI by itself. A store receipt in the app is only an
   in-session hint; the server answers from `entitlements`.
2. **One error.** Free user on an AI endpoint: `403 { error: { code: "pro_required", paywall: true, feature } }`.
   `requirePro` (rebuild, forced meal-plan regenerate) now throws the same code. The app opens the
   Pro sheet; if the app already holds a Pro receipt (webhook late) it shows "activating" and runs
   `/v1/me/subscription/sync` instead (never free AI).
3. **Deterministic by default.** Endpoints that also have a no-AI path default to it, so old app
   builds can never fire AI on their own:
   - `POST /v1/plans/generate` default = deterministic preview (heuristic generator over the exercise
     catalog, zero cost, any user). `{ personalize: true }` = AI plan, Pro only, once per week
     (a second call returns the existing personalised plan, no AI).
   - `POST /v1/meal-plan/generate` default = deterministic day plan. `{ ai: true }` (or the existing
     `force: true` rebuild tap) = AI, Pro only.
   - `GET /v1/voice/cue/today` default = text only (device TTS, $0). `?audio=1` = ElevenLabs, Pro only
     (free gets text, no error).
4. **Explicit taps only.** Every AI request in the app comes from a user tap. Mount / focus /
   background paths call only the deterministic defaults.
5. **Three layers** so a missed route still cannot spend:
   - L1 route gate `requireAiAccess` (403) on every AI endpoint.
   - L2 `withAiCredits`: a paid call for a free user throws `pro_required` before reserve or provider.
   - L3 `canSpend` / `assertCanSpend`: free tier = no paid call (adapters fall back to heuristic;
     voice throws). Check-in coach message and exercise tagging run only for Pro.
6. **Dedupe.** `ai_request_dedupe` (migration 0025): per user + feature, key = `Idempotency-Key`
   header or SHA-256 of the body. Same key within 60 s replays the stored response; a duplicate while
   the first is running gets `409 conflict`. Failures delete the claim so a retry runs. Applied to
   coach advise, coach revise, meal estimate, meal-plan AI generate + rebalance, plan personalise.

## Endpoints

| Endpoint | Free | Pro |
| --- | --- | --- |
| `POST /v1/coach/advise` | 403 `pro_required` | AI (coach credits) |
| `POST /v1/coach/revise` (plan chat) | 403 | AI (revise) |
| `POST /v1/coach/revise/apply` | allowed (no AI; drafts exist only for Pro) | same |
| `POST /v1/meals/estimate` (photo + text) | 403 | AI (meal_estimate) |
| `POST /v1/meal-plan/generate` | deterministic; `ai`/`force` → 403 | deterministic by default, `ai`/`force` → AI |
| `POST /v1/meal-plan/:id/rebalance` | 403 | AI |
| `POST /v1/meal-plan/:id/swap` | allowed (heuristic only, no AI) | same |
| `POST /v1/plans/generate` | deterministic preview | preview; `personalize` → AI once/week |
| `POST /v1/plans/rebuild/preview` + `apply` | 403 | AI |
| `POST /v1/recipe/:mealId/generate` | 403 | AI (recipe_gen) |
| `POST /v1/recipe/chat` | 403 | AI (chef_chat) |
| `GET /v1/recipe/:mealId` | template / cached recipe (no AI) | same |
| `GET /v1/voice/cue/today` | text only | text; `?audio=1` → ElevenLabs |
| `POST /v1/check-ins` | saved, no coach message | saved + AI coach message |
| `POST /v1/workouts/:id/exercises` (custom name tag) | heuristic tagger | AI tagger |
| `POST /v1/meals` with `analyzeAsync` | job row only (no consumer ships today) | same; gate the consumer when it lands |
| `POST /v1/templates/ai` (AMI-236) | 403 (before Zod, no provider call) | AI draft (template_gen, 2 credits); nothing saved |
| `POST /v1/coach/revise` typed "make me a push workout" | 403 (route gate) | `action: template_draft` (template_gen, 2 credits), no plan edit |
| `/v1/templates` CRUD, duplicate, from-session, start `{ templateId }` | allowed (no AI) | same |

**AMI-236 cost row:** `template_gen` = 2 credits, Pro 20 calls/day, 60/month action cap, free 0,
max 900 output tokens (`OPENAI_MODEL_TEMPLATE_GEN` → `OPENAI_MODEL`). Dedupe key: `Idempotency-Key`
(`tpl-ai:<uuid>` per tap), else body hash + `preferences.updated_at`. Heuristic fallback (provider
down, invalid output, fewer than 3 valid rows, daily cap) releases the hold. Free-in-app coverage:
`scripts/assert-free-in-app.ts` (runs with `test:ai-paywall`).

## Onboarding

Before: the generating screen called `POST /v1/plans/generate` → OpenAI plan before the paywall.
Now the same call returns the deterministic preview (same templates, train days, starting loads,
equipment fit as the heuristic adapter). The user still sees a real plan, then the paywall.
After purchase / restore / dev trial, the paywall calls `personalizePlanAfterPurchase()` once:
`POST /v1/plans/generate { personalize: true }` with key `personalize:<userId>:<weekStart>`. If the
server is not entitled yet (webhook late) the call gets 403 and a local "pending" flag stays set;
the next Today load retries it while the flag is set and the account reads Pro, then clears it.
It never runs on a plain app open without a pending purchase.

## Data model

- Migration `0025_ai_request_dedupe.sql`: `ai_request_dedupe(user_id, dedupe_key, feature, status,
  response_json, created_at)`, PK `(user_id, dedupe_key)`. Rows older than 10 minutes are swept lazily.
- `DEFAULT_MONTHLY_GRANT.free = 0`, `ABS_MONTHLY_CREDITS.free = 0`, free USD cap 0, free action caps 0,
  free daily calls 0. `AI_CREDITS_FREE_GRANT` env still exists (default 0) and is shown in admin.
  Old free rows this month (granted 200) read as 0 left because the free ceiling is 0.

## Cost

Free users: $0 AI (no OpenAI, no ElevenLabs). Pro: unchanged caps. Onboarding: one heuristic plan
per quiz run (no cost) + at most one AI plan per paying user per week from the purchase trigger.
Daily meal plans for Pro become deterministic unless the user taps Rebuild / Build with AI.

## Abuse

- Direct API calls by free accounts: L1/L2/L3 all refuse; no reservation, no provider call.
- `x-mirra-ai-mode: heuristic` no longer opens AI endpoints to free users (gate runs first).
- Replayed purchase: entitlement comes only from the webhook / RevenueCat REST sync.
- Retry storms: dedupe + existing daily caps + monthly credits.
- Dev header (`x-mirra-user-id`) works only when `ALLOW_DEV_USER_HEADER=true` and not production;
  dev Pro comes from `POST /v1/credits/dev/entitlement` (404 in production). e2e seed calls it.

## Admin (mirra-web `apps/admin`)

- User page: new "AI access" row: unlocked (status) or locked (not paying / expired), and credits
  used / left. Free users show "0 free credits (AI_CREDITS_FREE_GRANT)".
- `AdminOps.health()` adds `aiGate: { mode: "pro_only", freeMonthlyGrant, proMonthlyGrant }`, shown on
  the user page. Admin bonus credits (`adjustCredits`) stay as they are; they only help Pro users,
  because the gate checks the entitlement first. To unlock a user, support uses `resyncSubscription`.

## What can break (cases)

| Case | Result | Covered by |
| --- | --- | --- |
| free / new account calls each AI endpoint | 403 `pro_required`, no reserve, no provider fetch | `test:ai-paywall` |
| trial / active / grace | AI allowed, credits charged | `test:ai-paywall` |
| expired / refunded (CANCELLATION past expiry) | free | `test:ai-paywall` + `test:revenuecat` |
| billing retry, no grace | free after expiry | `test:revenuecat` (state mapping) |
| Pro row past `expiresAt` (late EXPIRATION webhook) | free | `test:ai-paywall` |
| webhook late after purchase | server 403 → app "activating" + sync, never free AI | mobile `ai-gate.test.ts` |
| onboarding new / mid / done | preview plan, no AI; reset re-run also preview | `test:ai-paywall`, `test:onboarding-guard` |
| personalise twice same week | second call no AI, same plan | `test:ai-paywall` |
| personalise before onboarding | 400 (unchanged) | `test:ai-paywall` |
| duplicate identical request (retry) | replay, charged once | `test:ai-paywall` |
| duplicate while running | 409 | `test:ai-paywall` |
| AI provider down | heuristic fallback, hold released, dedupe claim cleared | existing `withAiCredits` + `test:ai-paywall` |
| offline | app shows existing offline copy; no auto retry loop | unchanged |
| dev header / Google / Apple accounts | same gate (keyed by user id only) | `test:ai-paywall` (dev header via app.request) |
| empty plan / no onboarding | 400 / 409 unchanged | existing tests |
| admin bonus to a free user | still locked (gate first) | `test:ai-paywall` |

Flows touched: onboarding generating screen, post-auth plan sync, Today plan ensure, Fuel meal plan
ensure + rebuild, meal snap / describe, Chef recipe + chat, plan chat, coach rebuild, check-in,
spoken cue, paywall purchase / restore / dev trial, admin user page.

## AMI-231 review fixes (r5)

| # | Change | What can break → covered by |
| --- | --- | --- |
| 1 | Gate opened inside a sheet (Chef, food prefs) closes that sheet first, shows after its slide-out (`ui/kit/sheet-stack.ts`, used by every `AiLimitSheet` open) | no sheet / open sheet / sheet already closing / sheet ignores close (1.5 s fallback) / two gates → `sheet-stack.test.ts` |
| 2 | Personalise runs AI once per user, only over the untouched onboarding preview. Restore, later week, coach rebuild, edited preview (`source = onboarding_edited`), onboarding redo → job done with the current plan, no AI | `test:ai-review` + `test:ai-paywall` (same week) |
| 3 | `force` + `ai: false` = deterministic meal-plan rebuild for any user; `force` alone still AI (old builds) | `test:ai-review`, `ai-gate.test.ts` |
| 4 | Dedupe stale-claim DELETE is compare-and-delete on the `created_at` read | race test in `test:ai-review` (fails on old code) |
| 5 | Body-hash dedupe keys for meal-plan AI, rebalance, revise include a plan/meal-day state token; `Idempotency-Key` stays a pure retry key | `test:ai-review` |
| 6 | Volt pose A→B→A inside the squash cancels it; the swap point reads the latest pose | not unit-testable (worklet timing); e2e |
| 7 | `/v1/today?date=` = device date when a real YYYY-MM-DD, else profile tz (no 400) | `test:missed-day` |
| 8 | One shared Reduce Motion listener pair | `reduced-motion-store.test.ts` |

No migration: plan `source` is free text and nothing branches on it.
