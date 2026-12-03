/** Cloudflare bindings for Mirra API. Regenerate via `npm run cf-typegen` when wrangler changes. */
export type MirraEnv = {
  DB: D1Database;
  MEDIA: R2Bucket;
  APP_NAME: string;
  APP_VERSION: string;
  /**
   * DEV ONLY — set `"true"` in wrangler vars for local/smoke / day-test.
   * When enabled, `x-mirra-user-id` (alias `x-user-id`) bypasses session auth
   * and upserts an ephemeral users row. Ignored when any of MIRRA_ENV / APP_ENV /
   * ENVIRONMENT is `production` (fail-closed).
   */
  ALLOW_DEV_USER_HEADER?: string;
  /**
   * Runtime marker. Prefer `MIRRA_ENV=production` for real prod Workers.
   * Also honors `APP_ENV` / `ENVIRONMENT` = `production` for fail-closed checks.
   */
  MIRRA_ENV?: string;
  APP_ENV?: string;
  ENVIRONMENT?: string;
  /** Better Auth base URL (e.g. http://127.0.0.1:8787 or workers.dev). */
  APP_URL?: string;
  /** Better Auth signing secret — set via wrangler secret / .dev.vars. */
  BETTER_AUTH_SECRET?: string;
  /** Google OAuth (Better Auth social). Both required to enable Google. */
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  /**
   * Sign in with Apple (AMI-217). All four required to enable Apple; else the
   * provider is off and `/api/auth/providers` reports `apple: false`.
   * APPLE_CLIENT_ID = Services ID (web audience); native tokens use the bundle id.
   */
  APPLE_CLIENT_ID?: string;
  APPLE_TEAM_ID?: string;
  APPLE_KEY_ID?: string;
  /** Contents of the `.p8` Sign in with Apple key (PEM, `\n` escapes allowed). */
  APPLE_PRIVATE_KEY?: string;
  /** iOS bundle id (native `aud`). Default `ai.mirra.app`. */
  APPLE_APP_BUNDLE_ID?: string;
  /**
   * AI backend: `openai` | `heuristic` | `anthropic` | `workers-ai`.
   * Empty = auto (OpenAI key → openai, else heuristic). See integrations.md.
   */
  AI_PROVIDER?: string;
  OPENAI_API_KEY?: string;
  /** Chat model id; defaults to gpt-4o-mini when unset. */
  OPENAI_MODEL?: string;
  /** AMI-199: per-feature model overrides (fall back to OPENAI_MODEL). See lib/ai/feature-config.ts. */
  OPENAI_MODEL_MEAL_PLAN?: string;
  OPENAI_MODEL_PLAN_GEN?: string;
  OPENAI_MODEL_REVISE?: string;
  OPENAI_MODEL_COACH?: string;
  OPENAI_MODEL_MEAL_ESTIMATE?: string;
  OPENAI_MODEL_CHEF?: string;
  OPENAI_MODEL_EXERCISE_TAG?: string;
  /** AMI-236: AI workout template drafts. */
  OPENAI_MODEL_TEMPLATE_GEN?: string;
  /** AMI-236: templates per user (default 50, lib/template-limits.ts). Shown on the admin config page. */
  TEMPLATES_MAX_PER_USER?: string;
  /** Optional OpenAI-compatible base URL (local mock for smoke). Default api.openai.com/v1. */
  OPENAI_BASE_URL?: string;
  /** Chef chat: max user turns per planned-meal thread (default 8). */
  RECIPE_CHAT_MAX_TURNS?: string;
  /** Chef chat: max user messages per minute per user (default 6). */
  RECIPE_CHAT_RATE_PER_MIN?: string;
  /** Reserved for Anthropic PlanGenerator / CoachAdvisor adapters. */
  ANTHROPIC_API_KEY?: string;
  ANTHROPIC_MODEL?: string;
  /** ElevenLabs TTS (spoken coach cues). Secret: `wrangler secret put ELEVENLABS_API_KEY`. */
  ELEVENLABS_API_KEY?: string;
  /** Voice id; defaults to a premade voice when unset. */
  ELEVENLABS_VOICE_ID?: string;
  /** TTS model; defaults to eleven_multilingual_v2 (eleven_flash_v2_5 is ~half price). */
  ELEVENLABS_MODEL?: string;
  /** `elevenlabs` | `stub`. Empty = elevenlabs when a key exists, else stub (text-only). */
  VOICE_PROVIDER?: string;
  /** `off` | `shadow` | `enforce`. Default `shadow` (ledger written, never blocks). */
  AI_CREDITS_MODE?: string;
  /** Monthly credit grant overrides (integers). Defaults: free 200, pro 400 (AMI-199). */
  AI_CREDITS_FREE_GRANT?: string;
  AI_CREDITS_PRO_GRANT?: string;
  /** Monthly provider-cost ceilings in USD micros (1_000_000 = $1). Defaults: free $0.50, pro $6. */
  AI_USD_CAP_FREE_MICROS?: string;
  AI_USD_CAP_PRO_MICROS?: string;
  /**
   * AMI-216: shared HMAC secret for AdminOps RPC (>= 32 chars). Same value on Worker `mirra-admin`.
   * `wrangler secret put ADMIN_RPC_SIGNING_SECRET`. Unset = every admin write is refused.
   */
  ADMIN_RPC_SIGNING_SECRET?: string;
  /** `true` lets referral redemptions award bonus credits. Default off (stub). */
  REFERRAL_TOPUP_ENABLED?: string;
  /**
   * AMI-218: shared secret RevenueCat sends as `Authorization: Bearer <secret>` on webhooks.
   * `wrangler secret put REVENUECAT_WEBHOOK_SECRET`. Unset = webhook rejects everything (401).
   */
  REVENUECAT_WEBHOOK_SECRET?: string;
  /** RevenueCat secret REST key (`sk_…`) for reconcile / re-sync. Unset = stub reconciler. */
  REVENUECAT_SECRET_API_KEY?: string;
  /** Entitlement identifier in RevenueCat. Default `pro`. */
  REVENUECAT_ENTITLEMENT_ID?: string;
  /** `true` = drop SANDBOX webhook events. Default off: App Review buys with sandbox accounts on prod. */
  REVENUECAT_IGNORE_SANDBOX?: string;
};
