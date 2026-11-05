import { eq } from "drizzle-orm";

import type { AppDB } from "../db";
import { preferences, profiles } from "../db/schema";
import { cycleLineOn } from "../lib/onboarding-v2";

/**
 * AMI-188: whether the coach gets the cycle line (female + flag on). Reads only the boolean
 * and the sex; there is nothing else to read. Never fails a coach call (false on error).
 */
export const loadCycleAware = async (db: AppDB, userId: string): Promise<boolean> => {
  try {
    const [row] = await db
      .select({ sex: profiles.sex, cycleAware: preferences.cycleAware })
      .from(preferences)
      .leftJoin(profiles, eq(profiles.userId, preferences.userId))
      .where(eq(preferences.userId, userId))
      .limit(1);
    return cycleLineOn(row?.sex, row?.cycleAware);
  } catch (err) {
    console.warn("[coach-cycle] load failed", err instanceof Error ? err.message : String(err));
    return false;
  }
};
