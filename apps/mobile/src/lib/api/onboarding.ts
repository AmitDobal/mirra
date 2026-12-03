import { logger } from "@/lib/logger";

import { apiFetch } from "./client";
import type { OnboardingPutBody, PlanGenerateResponse } from "./types";

export const putOnboarding = (body: OnboardingPutBody) => {
  // AMI-180 QA: the S43 commitment rides on this body (dev builds only).
  if (__DEV__) {
    logger.info("onboarding.put", { reset: body.reset ?? false, commitment: body.commitment ?? null });
  }
  return apiFetch<{ ok: true }>("/v1/onboarding", { method: "PUT", body });
};

/**
 * AMI-224: default = deterministic preview (no AI; onboarding, post-auth and Today ensure use it).
 * `personalize: true` = the one AI plan after purchase (Pro only, server dedupes per week).
 */
export const generatePlan = (idempotencyKey?: string, opts: { readonly personalize?: boolean } = {}) =>
  apiFetch<PlanGenerateResponse>("/v1/plans/generate", {
    method: "POST",
    body: opts.personalize ? { personalize: true } : {},
    idempotencyKey,
  });
