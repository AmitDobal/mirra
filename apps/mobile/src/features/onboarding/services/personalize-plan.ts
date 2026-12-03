import { clearCached, getCached, setCached } from "@/db";
import { generatePlan, getCurrentPlan, getPlanJob } from "@/lib/api";
import {
  mondayOf,
  PERSONALIZE_PENDING_TTL_MS,
  personalizeKey,
  shouldResumePersonalize,
} from "@/lib/api/ai-gate";
import { getAuthUserId } from "@/lib/auth/session";
import { localTodayIso } from "@/lib/datetime";
import { errorMessage, logger } from "@/lib/logger";
import { useEntitlementStore } from "@/stores/entitlement-store";
import { usePlanStore } from "@/stores/plan-store";

/**
 * AMI-224: the one AI-personalised plan, triggered by the purchase (never by an app open).
 * Before payment the user saw the deterministic preview. After purchase / restore / dev trial
 * the paywall calls `personalizePlanAfterPurchase()`. If the server is not entitled yet (webhook
 * late → 403) the pending mark stays and Today retries it while the account reads Pro.
 * The server personalises once per user, only over the untouched preview; any other call keeps
 * the current plan (personalised, edited or rebuilt) and runs no AI (AMI-231).
 */
const PENDING_KEY = "ai:personalize-pending";
const POLL_MS = 500;
const POLL_MAX = 60;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

let inflight: Promise<boolean> | null = null;

const runPersonalize = (): Promise<boolean> => {
  if (inflight) return inflight;
  inflight = (async () => {
    const userId = getAuthUserId();
    if (!userId) return false;
    try {
      const key = personalizeKey(userId, mondayOf(localTodayIso()));
      const { jobId } = await generatePlan(key, { personalize: true });
      for (let i = 0; i < POLL_MAX; i += 1) {
        const job = await getPlanJob(jobId);
        if (job.status === "failed") return false;
        if (job.status === "done") {
          const plan = await getCurrentPlan();
          if (plan?.days?.length) usePlanStore.getState().setPlan(plan);
          await clearCached(PENDING_KEY).catch(() => undefined);
          logger.info("plan.personalize.done", { jobId });
          return true;
        }
        await sleep(POLL_MS);
      }
      return false;
    } catch (err) {
      // 403 pro_required = webhook late; keep pending. Offline / 5xx: keep pending too.
      logger.warn("plan.personalize.failed", { message: errorMessage(err) });
      return false;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
};

/** Call once from the paywall after a confirmed purchase / restore / dev trial. Non-blocking. */
export const personalizePlanAfterPurchase = async (): Promise<boolean> => {
  await setCached(PENDING_KEY, { at: Date.now() }, PERSONALIZE_PENDING_TTL_MS).catch(() => undefined);
  return runPersonalize();
};

/** Today load: retry only a purchase-pending personalise, only for a Pro account. */
export const resumePendingPersonalize = async (): Promise<void> => {
  const pending = await getCached<{ at: number }>(PENDING_KEY).catch(() => null);
  const go = shouldResumePersonalize({
    pendingAt: pending?.payload.at ?? null,
    entitlementStatus: useEntitlementStore.getState().status,
    nowMs: Date.now(),
  });
  if (go) await runPersonalize();
};
