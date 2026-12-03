/**
 * AMI-224 hard AI paywall, client side. Pure (no RN / API-client imports) so it runs under
 * `tsx --test`. API errors are matched by shape (`status`, `code`), not class.
 *
 * The server answers every AI endpoint for a non-Pro account with
 * `403 { code: "pro_required", paywall: true }`. The app never unlocks AI on its own.
 */
export type AiGateAction = "paywall" | "activating" | null;

const ENTITLED = new Set(["trial", "active", "grace"]);

const fieldOf = (err: unknown, key: "status" | "code"): unknown =>
  err && typeof err === "object" ? (err as Record<string, unknown>)[key] : undefined;

/** True for the paywall answer (`pro_required`, or the older `forbidden` from `requirePro`). */
export const isProRequired = (err: unknown): boolean => {
  if (fieldOf(err, "status") !== 403) return false;
  const code = fieldOf(err, "code");
  return code === "pro_required" || code === "forbidden";
};

/**
 * What to show for an AI error:
 *  - `paywall`: not paying → Pro sheet → paywall
 *  - `activating`: the app already holds a Pro receipt but the server does not know yet (webhook
 *    late) → "activating" sheet + server sync, never free AI
 *  - null: not a paywall error (caller keeps its own error copy)
 */
export const aiGateAction = (err: unknown, localEntitlementStatus: string | null | undefined): AiGateAction => {
  if (!isProRequired(err)) return null;
  return localEntitlementStatus && ENTITLED.has(localEntitlementStatus) ? "activating" : "paywall";
};

/** Monday (YYYY-MM-DD) of the week holding `iso` (a local calendar date). */
export const mondayOf = (iso: string): string => {
  const d = new Date(`${iso}T12:00:00Z`);
  const back = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - back);
  return d.toISOString().slice(0, 10);
};

/** Pending post-purchase personalise lives this long; past it Today stops retrying. */
export const PERSONALIZE_PENDING_TTL_MS = 7 * 86_400_000;

/**
 * Should a Today load retry the post-purchase personalise? Only while a purchase left it pending,
 * the pending mark is fresh, and the account reads Pro. Never on a plain app open.
 */
export const shouldResumePersonalize = (input: {
  readonly pendingAt: number | null;
  readonly entitlementStatus: string | null | undefined;
  readonly nowMs: number;
}): boolean => {
  if (input.pendingAt === null) return false;
  if (input.nowMs - input.pendingAt > PERSONALIZE_PENDING_TTL_MS) return false;
  return Boolean(input.entitlementStatus && ENTITLED.has(input.entitlementStatus));
};

/** Idempotency key for the one post-purchase personalised plan (server also dedupes per week). */
export const personalizeKey = (userId: string, weekStart: string): string => `personalize:${userId}:${weekStart}`;

/**
 * `POST /v1/meal-plan/generate` body (AMI-231). `ai` defaults to true (an explicit tap). The server
 * reads `force` alone as AI, so a rebuild without AI must send `ai: false` next to `force`;
 * otherwise a free account gets 403 and its new prefs never reach the plan.
 */
export const mealPlanGenerateBody = (
  date: string,
  force?: boolean,
  ai = true,
): { date: string; force?: true; ai?: boolean } => ({
  date,
  ...(force ? { force: true as const, ai } : ai ? { ai } : {}),
});
