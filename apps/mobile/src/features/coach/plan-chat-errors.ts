import type { planChatCopy } from "@/content/plan-chat";

/**
 * Plan chat error mapping (pure, no RN or API client imports, so `node --test` can load it).
 * Reads `status` / `code` structurally, which `MirraApiError` carries.
 */

type Copy = Pick<typeof planChatCopy, "error" | "reply">;

type ApiLike = { readonly status: number; readonly code: string; readonly message: string };

const apiLike = (err: unknown): ApiLike | null => {
  if (!(err instanceof Error)) return null;
  const { status, code } = err as Error & { status?: unknown; code?: unknown };
  if (typeof status !== "number") return null;
  return { status, code: typeof code === "string" ? code : "", message: err.message };
};

/** 429 (limit) and 400 (vague) are answers; timeouts, offline and 5xx may work on a resend. */
export const retryable = (err: unknown): boolean => {
  const api = apiLike(err);
  return !(api && (api.status === 429 || api.status === 400));
};

export const isLimit = (err: unknown): boolean => apiLike(err)?.status === 429;

/** Short line under the thread (≤8 words); the screen adds the retry pill when `retryable`. */
export const friendlyError = (err: unknown, l: Copy): string => {
  const api = apiLike(err);
  if (api?.status === 429) return l.error.limit;
  if (api?.status === 400) return l.error.vague;
  return l.error.offline;
};

/** 409 plan_changed / 410 draft_gone / 404: the draft can't be applied; ask for a resend. */
export const staleReply = (err: unknown, l: Copy): string | null => {
  const api = apiLike(err);
  if (!api) return null;
  if (api.status === 409 || api.code === "plan_changed") return l.reply.planChanged;
  if (api.status === 410 || api.status === 404 || api.code === "draft_gone") {
    return api.message.trim() || l.reply.draftGone;
  }
  return null;
};
