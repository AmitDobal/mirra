import { and, eq, inArray } from "drizzle-orm";

import type { AppDB } from "../db";
import { plans, workouts } from "../db/schema";

/** `plans.source` of the deterministic onboarding preview: the only plan a purchase may personalise. */
export const PREVIEW_SOURCE = "onboarding";
/** The preview after a user edit. A purchase / restore never replaces it with an AI plan (AMI-231). */
export const EDITED_PREVIEW_SOURCE = "onboarding_edited";

/**
 * Flag the onboarding preview as user-edited (exercise add / edit / delete, plan-chat apply).
 * No-op for any other plan source. Returns the statement so callers can put it in a batch.
 */
export const markPreviewEdited = (db: AppDB, where: { readonly planId: string } | { readonly workoutId: string }) =>
  db
    .update(plans)
    .set({ source: EDITED_PREVIEW_SOURCE })
    .where(
      and(
        eq(plans.source, PREVIEW_SOURCE),
        "planId" in where
          ? eq(plans.id, where.planId)
          : inArray(plans.id, db.select({ id: workouts.planId }).from(workouts).where(eq(workouts.id, where.workoutId))),
      ),
    );
