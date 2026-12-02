/**
 * AMI-220: ask the store whether this account can still get each product's free trial, without
 * ever blocking the paywall. Pure (no RN imports) so it tests in Node.
 */
import type { PurchasesPort, TrialEligibilityMap } from "./types";

/** The paywall shows no trial claim until eligibility arrives; past this it stops waiting. */
export const TRIAL_ELIGIBILITY_TIMEOUT_MS = 2500;

const EMPTY: TrialEligibilityMap = {};

/**
 * Resolves, never rejects. Missing method, not-ok result, a throw or a timeout → `{}`, which
 * the paywall reads as all-unknown (no trial copy). A late answer after the timeout is dropped.
 */
export const fetchTrialEligibility = async (
  port: Pick<PurchasesPort, "checkTrialEligibility">,
  productIds: readonly string[],
  timeoutMs: number = TRIAL_ELIGIBILITY_TIMEOUT_MS,
): Promise<TrialEligibilityMap> => {
  const ids = productIds.filter((id) => typeof id === "string" && id.length > 0);
  if (ids.length === 0 || typeof port.checkTrialEligibility !== "function") return EMPTY;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<TrialEligibilityMap>((resolve) => {
    timer = setTimeout(() => resolve(EMPTY), timeoutMs);
  });
  const call = (async () => {
    try {
      const result = await port.checkTrialEligibility!(ids);
      return result.ok ? result.value : EMPTY;
    } catch {
      return EMPTY;
    }
  })();
  try {
    return await Promise.race([call, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
};
