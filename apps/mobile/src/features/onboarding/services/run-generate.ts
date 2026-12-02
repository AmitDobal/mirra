import {
  generatePlan,
  getCurrentPlan as getApiCurrentPlan,
  getPlanJob,
  putOnboarding,
} from "@/lib/api";
import type { OnboardingPutBody, PlanJobResponse } from "@/lib/api/types";
import { usePlanStore } from "@/stores/plan-store";

import type { OnboardingAnswers, OnboardingWeekPlan } from "../types";
import { toOnboardingBody } from "../map-body";
import { generateLocalWeekPlan } from "./local-plan-generator";
import { useOnboardingStore } from "../store";
import { loadFunnelSnapshot } from "./funnel-state";
import {
  decideOnboardingSubmit,
  isQuizWalked,
  type SubmitDecision,
} from "./submit-guard";
import { persistOnboardingProfile, persistWeekPlan } from "./plan-persist";
import { uploadMirrorSelfie } from "./upload-mirror";

const POLL_MS = 400;
const POLL_MAX = 40;

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

const jobDone = (status: string) =>
  status === "done" || status === "succeeded";

const pollJob = async (jobId: string): Promise<PlanJobResponse> => {
  let last: PlanJobResponse = { status: "queued" };
  for (let i = 0; i < POLL_MAX; i++) {
    last = await getPlanJob(jobId);
    // S11b progress reads queued → running from here (AMI-190).
    usePlanStore.getState().setJob(jobId, last);
    if (jobDone(last.status) || last.status === "failed") return last;
    await sleep(POLL_MS);
  }
  return last;
};

const normalizeApiPlan = (raw: unknown): OnboardingWeekPlan | null => {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;

  if (r.plan && typeof r.plan === "object") {
    const p = r.plan as Record<string, unknown>;
    const days = Array.isArray(r.days) ? r.days : [];
    const workouts = Array.isArray(r.workouts) ? r.workouts : [];
    if (!p.id) return null;
    const summary =
      p.summary && typeof p.summary === "object"
        ? (p.summary as OnboardingWeekPlan["summary"])
        : undefined;
    return {
      id: String(p.id),
      version: Number(p.version ?? 1),
      status: String(p.status ?? "ready"),
      weekStart: String(p.weekStart ?? ""),
      summary,
      days: days as OnboardingWeekPlan["days"],
      workouts: workouts as OnboardingWeekPlan["workouts"],
      source: "api",
    };
  }

  if (typeof r.id === "string" && Array.isArray(r.days)) {
    return {
      id: r.id,
      version: Number(r.version ?? 1),
      status: String(r.status ?? "ready"),
      weekStart: String(r.weekStart ?? ""),
      summary: r.summary as OnboardingWeekPlan["summary"],
      days: r.days as OnboardingWeekPlan["days"],
      workouts: [],
      source: "api",
    };
  }

  return null;
};

const tryApiGenerate = async (
  body: OnboardingPutBody,
): Promise<OnboardingWeekPlan> => {
  // 409 already_onboarded (no reset) → throws → local fallback; never overwrites.
  await putOnboarding(body);
  const key = `onb-${Date.now()}`;
  // S11b progress (AMI-190): the generate request is in flight → step 2, keyed by the
  // idempotency key until the server returns the real job id.
  usePlanStore.getState().setJob(key, { status: "queued" });
  const { jobId } = await generatePlan(key);
  usePlanStore.getState().setJob(jobId, { status: "queued" });
  const job = await pollJob(jobId);
  usePlanStore.getState().setJob(jobId, job);
  if (job.status === "failed") {
    throw new Error(job.error ?? "Plan job failed");
  }
  if (!jobDone(job.status)) {
    throw new Error("Plan job timed out");
  }
  const raw = await getApiCurrentPlan();
  if (!raw?.days?.length) {
    throw new Error("Empty current plan");
  }
  usePlanStore.getState().setPlan(raw);
  const plan = normalizeApiPlan(raw);
  if (!plan || plan.days.length === 0) {
    throw new Error("Empty current plan");
  }
  return plan;
};

/**
 * AMI-177: may this generating screen write onboarding? Only after the quiz was walked
 * in this session, and never over an onboarded + entitled account.
 */
export const checkOnboardingSubmit = async (): Promise<SubmitDecision> => {
  const quizWalked = isQuizWalked();
  if (!quizWalked) return "skip";
  const snapshot = await loadFunnelSnapshot();
  return decideOnboardingSubmit({
    quizWalked,
    serverOnboarded: snapshot.serverOnboarded,
    entitled: snapshot.entitled,
  });
};

/**
 * PUT onboarding → POST generate → poll; local heuristic fallback.
 * Stamps `plan_generated_at` only — funnel complete waits for auth/paywall.
 * `reset` = quiz re-run over a completed server profile (see `checkOnboardingSubmit`).
 */
export const runOnboardingGenerate = async (
  answers: OnboardingAnswers,
  opts: { readonly reset?: boolean } = {},
): Promise<OnboardingWeekPlan> => {
  // Retry a mirror upload that soft-failed earlier; never blocks the plan.
  await uploadMirrorSelfie();
  const { mirrorMediaId, mirrorMediaOwnerId } = useOnboardingStore.getState();
  const mapped = toOnboardingBody({ ...answers, mirrorMediaId, mirrorMediaOwnerId });
  const body: OnboardingPutBody = opts.reset ? { ...mapped, reset: true } : mapped;
  await persistOnboardingProfile(body);

  try {
    const apiPlan = await tryApiGenerate(body);
    return persistWeekPlan(apiPlan, "api");
  } catch {
    return generateLocalWeekPlan(body);
  }
};
