import type { ContentfulStatusCode } from "hono/utils/http-status";

export type ApiErrorCode =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "validation_error"
  | "conflict"
  | "rate_limited"
  | "ai_credits_exhausted"
  | "ai_spend_cap"
  | "ai_action_cap"
  | "thread_capped"
  | "constraint_violation"
  | "unsafe_output"
  /** Plan chat draft: the plan changed after the preview (409). */
  | "plan_changed"
  /** Plan chat draft: already applied or expired (410). */
  | "draft_gone"
  /** PUT /v1/onboarding over a completed profile without `reset: true` (409). */
  | "already_onboarded"
  /** AMI-216: the admin console suspended this account (users.banned). */
  | "account_suspended"
  /** AMI-224: AI feature for a user without a live Pro entitlement (403, `paywall: true`). */
  | "pro_required"
  /** AMI-236: a per-user cap (e.g. 50 templates) is full (409, `limit` + `kind`). */
  | "limit_reached"
  | "internal";

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: ContentfulStatusCode;
  /** Extra machine-readable fields merged into `error` (e.g. `resetsAt`). */
  readonly details?: Record<string, unknown>;

  constructor(
    code: ApiErrorCode,
    message: string,
    status: ContentfulStatusCode,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export const unauthorized = (message = "Authentication required") =>
  new ApiError("unauthorized", message, 401);

export const forbidden = (message = "Forbidden") =>
  new ApiError("forbidden", message, 403);

export const notFound = (message = "Not found") =>
  new ApiError("not_found", message, 404);

export const conflict = (message: string) =>
  new ApiError("conflict", message, 409);

export const validationError = (message: string) =>
  new ApiError("validation_error", message, 400);

export const badRequest = (message: string) =>
  new ApiError("validation_error", message, 400);

/** AMI-216: admin-suspended account (`users.banned`). */
export const accountSuspended = () =>
  new ApiError("account_suspended", "This account is suspended. Contact support.", 403);

/** AMI-236: per-user cap reached (409). The app maps `kind` to a notice. */
export const limitReached = (kind: string, limit: number, message: string) =>
  new ApiError("limit_reached", message, 409, { limit, kind });

/** AMI-224: the hard AI paywall. One code for every AI endpoint and `requirePro`. */
export const proRequired = (feature?: string) =>
  new ApiError("pro_required", "Mirra Pro unlocks AI coaching", 403, {
    paywall: true,
    ...(feature ? { feature } : {}),
  });
