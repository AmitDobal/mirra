/**
 * Onboarding v2 fields (AMI-186 contracts, AMI-188 storage): focus areas, cycle flag,
 * strength baseline, flow version. All optional; null columns = old behavior everywhere.
 */
import {
  FocusAreaSchema,
  StrengthBaselineEntrySchema,
  type FocusArea,
  type OnboardingPreferences,
  type StrengthBaselineEntry,
} from "@mirra/contracts";
import { z } from "zod";

import type { preferences } from "../db/schema";
import { parseJsonColumn } from "./json";

type PrefsRow = typeof preferences.$inferSelect;

/** Exact coach-context line (onboarding-v2-motion §2.4). Never in meal / recipe contexts. */
export const CYCLE_COACH_LINE =
  "User asked to flex intensity around her cycle. Ask how she feels; never infer or mention a phase.";

const FocusListSchema = z.array(FocusAreaSchema).max(3);
const BaselineListSchema = z.array(StrengthBaselineEntrySchema).max(4);

/** Stored focus areas; [] when unset or corrupt. */
export const focusAreasOf = (row: Pick<PrefsRow, "focusAreasJson">): FocusArea[] => {
  const parsed = FocusListSchema.safeParse(parseJsonColumn<unknown>(row.focusAreasJson, null));
  return parsed.success ? parsed.data : [];
};

/** Stored baseline; [] when unset or corrupt. */
export const strengthBaselineOf = (
  row: Pick<PrefsRow, "strengthBaselineJson">,
): StrengthBaselineEntry[] => {
  const parsed = BaselineListSchema.safeParse(parseJsonColumn<unknown>(row.strengthBaselineJson, null));
  return parsed.success ? parsed.data : [];
};

/** The flag only counts for `sex = female`; anything else stores / reads as null. */
export const cycleAwareFor = (
  sex: string | null | undefined,
  value: boolean | null | undefined,
): boolean | null => (sex === "female" && typeof value === "boolean" ? value : null);

/** True only when the coach may get the cycle line. */
export const cycleLineOn = (sex: string | null | undefined, flag: boolean | null | undefined): boolean =>
  cycleAwareFor(sex, flag) === true;

const dedupe = <T>(xs: readonly T[]): T[] => [...new Set(xs)];

type V2Input = Pick<
  OnboardingPreferences,
  "focusAreas" | "cycleAware" | "strengthBaseline" | "flowVersion"
>;

/**
 * Column patch for the v2 fields. A key the client omitted (undefined) leaves its column untouched,
 * except `cycle_aware`, which is cleared whenever the sex is not female.
 */
export const v2Columns = (p: V2Input, sex: string | null | undefined) => ({
  ...(p.focusAreas !== undefined && {
    focusAreasJson: p.focusAreas ? JSON.stringify(dedupe(p.focusAreas)) : null,
  }),
  ...((p.cycleAware !== undefined || sex !== "female") && { cycleAware: cycleAwareFor(sex, p.cycleAware) }),
  ...(p.strengthBaseline !== undefined && {
    strengthBaselineJson: p.strengthBaseline?.length ? JSON.stringify(p.strengthBaseline) : null,
  }),
  ...(p.flowVersion !== undefined && { flowVersion: p.flowVersion?.trim() || null }),
});

/** DB row → API echo (GET /v1/me, PATCH responses). */
export const v2Out = (row: PrefsRow) => ({
  focusAreas: row.focusAreasJson == null ? null : focusAreasOf(row),
  cycleAware: row.cycleAware ?? null,
  strengthBaseline: row.strengthBaselineJson == null ? null : strengthBaselineOf(row),
  flowVersion: row.flowVersion ?? null,
});
