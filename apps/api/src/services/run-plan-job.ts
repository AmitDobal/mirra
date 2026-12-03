import { and, desc, eq } from "drizzle-orm";

import type { AppDB } from "../db";
import { planJobs, plans, preferences, profiles } from "../db/schema";
import type { MirraEnv } from "../env";
import { resolveAiProvider } from "../lib/ai/resolve-provider";
import { localDateIn, mondayOf } from "../lib/dates";
import { badRequest } from "../lib/errors";
import { newId } from "../lib/id";
import { parseJson } from "../lib/json";
import { getPersonalizationContext } from "../lib/personalization-context";
import { getPlanGenerator } from "../lib/plan-generator";
import { withAiCredits } from "./credits-gate";
import { persistGeneratedPlan } from "./persist-plan";
import { PREVIEW_SOURCE } from "./plan-edit-mark";
import { buildPlanPrefsJson, buildPlanProfileJson } from "./plan-input";

type RunOpts = {
  db: AppDB;
  env: MirraEnv;
  userId: string;
  weekStart?: string;
  /** AMI-224: true = AI plan (route checked Pro). Omitted = deterministic preview, no AI. */
  personalize?: boolean;
};

/** `plans.source` of an AI-personalised plan (AMI-224/231: at most one per user, ever). */
export const PERSONALIZED_SOURCE = "personalized";

/**
 * AMI-231: personalise only once, and only over the untouched onboarding preview. Returns the
 * current plan id to keep (no AI, nothing superseded) when the user was ever personalised, or the
 * current plan is not the pristine preview (edited, coach rebuild, later regenerate). Null = run.
 * Restore / repeat purchase in a later week therefore never replaces a personalised or edited plan.
 */
export const planToKeepOnPersonalize = async (db: AppDB, userId: string): Promise<string | null> => {
  const [current] = await db
    .select({ id: plans.id, source: plans.source })
    .from(plans)
    .where(and(eq(plans.userId, userId), eq(plans.status, "ready")))
    .orderBy(desc(plans.version))
    .limit(1);
  // No current plan: nothing to replace, the paid AI plan is the user's first real plan.
  if (!current) return null;
  if (current.source !== PREVIEW_SOURCE) return current.id;
  const [before] = await db
    .select({ id: plans.id })
    .from(plans)
    .where(and(eq(plans.userId, userId), eq(plans.source, PERSONALIZED_SOURCE)))
    .limit(1);
  return before ? current.id : null;
};

/** Create plan_job + PlanGenerator fill of plans/days/workouts. */
export const runPlanGenerateJob = async ({
  db,
  env,
  userId,
  weekStart: weekStartOpt,
  personalize = false,
}: RunOpts): Promise<{ jobId: string; reused?: boolean }> => {
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  const [prefs] = await db
    .select()
    .from(preferences)
    .where(eq(preferences.userId, userId))
    .limit(1);
  if (!profile?.onboardingCompletedAt || !prefs) {
    throw badRequest("Onboarding incomplete — PUT /v1/onboarding first");
  }

  const today = localDateIn(profile.timezone);
  const weekStart = weekStartOpt ?? mondayOf(today);
  const jobId = newId();
  const now = new Date();

  const kind = personalize ? "personalize" : "generate";
  const existing = personalize ? await planToKeepOnPersonalize(db, userId) : null;
  if (existing) {
    await db.insert(planJobs).values({
      id: jobId,
      userId,
      kind,
      status: "done",
      planId: existing,
      inputJson: JSON.stringify({ weekStart, reused: true }),
      createdAt: now,
      finishedAt: now,
    });
    return { jobId, reused: true };
  }

  await db.insert(planJobs).values({
    id: jobId,
    userId,
    kind,
    status: "running",
    inputJson: JSON.stringify({ weekStart }),
    createdAt: now,
  });

  try {
    // AMI-224: preview = heuristic adapter over the exercise catalog (templates, train days,
    // starting loads, equipment fit). Only `personalize` may reach a paid provider.
    const generator = getPlanGenerator(env, { db, userId, forceHeuristic: !personalize });
    const context = await getPersonalizationContext(env, db).build({
      userId,
      feature: "workout_plan",
      subjectId: weekStart,
      localDate: today,
    });
    const generated = await withAiCredits(
      { env, db, userId },
      {
        feature: "plan_gen",
        paid: personalize && resolveAiProvider(env) === "openai",
        wasPaid: (r) => r.summary.generator === "openai",
      },
      () =>
        generator.generate({
          userId,
          timezone: profile.timezone,
          weekStart,
          kind: "generate",
          prefsJson: buildPlanPrefsJson(prefs),
          profileJson: buildPlanProfileJson(profile),
          context,
        }),
    );

    const { planId } = await persistGeneratedPlan({
      db,
      userId,
      weekStart,
      source: personalize ? PERSONALIZED_SOURCE : PREVIEW_SOURCE,
      generated,
      // Preview: heuristic exercise tagger (env omitted) so no AI runs before payment.
      env: personalize ? env : undefined,
      trainDays: parseJson<number[]>(prefs.trainDaysJson, []),
    });

    await db
      .update(planJobs)
      .set({ status: "done", planId, finishedAt: new Date() })
      .where(eq(planJobs.id, jobId));

    return { jobId };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Plan generation failed";
    await db
      .update(planJobs)
      .set({ status: "failed", error: message, finishedAt: new Date() })
      .where(eq(planJobs.id, jobId));
    throw err;
  }
};
