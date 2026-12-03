import { and, desc, eq, lte } from "drizzle-orm";

import type { AppDB } from "../db";
import { attendanceDay } from "../db/schema";
import { addDays } from "../lib/dates";

type PlanDayLite = {
  readonly date: string;
  readonly dayIndex: number;
  readonly workoutId: string | null;
};

/** Monday = 0 … Sunday = 6, the plan's `dayIndex`. */
const mondayIndexOf = (isoDate: string): number => {
  const utcDay = new Date(`${isoDate}T12:00:00.000Z`).getUTCDay();
  return utcDay === 0 ? 6 : utcDay - 1;
};

/** Same day lookup as `/v1/today`: exact date first, else the same weekday of the stored week. */
export const plannedWorkoutOn = (days: readonly PlanDayLite[], isoDate: string): boolean => {
  const day =
    days.find((d) => d.date === isoDate) ??
    days.find((d) => d.dayIndex === mondayIndexOf(isoDate)) ??
    null;
  return day?.workoutId != null;
};

export type MissedInput = {
  /** A workout was planned for yesterday. */
  readonly plannedYesterday: boolean;
  /** Yesterday's attendance row says a session was finished. */
  readonly workoutDoneYesterday: boolean;
  /** The account was seen on or before yesterday (a new account cannot have missed a day). */
  readonly knownBeforeToday: boolean;
};

/** Pure rule behind `TodayResponse.missedYesterday` (AMI-228). */
export const isMissedYesterday = (i: MissedInput): boolean =>
  i.plannedYesterday && i.knownBeforeToday && !i.workoutDoneYesterday;

/**
 * Did the user skip yesterday's planned session? One indexed read of the most recent
 * attendance row up to yesterday; no AI, no writes. A rest day, a new account and a
 * finished session all return false.
 */
export const loadMissedYesterday = async (
  db: AppDB,
  userId: string,
  date: string,
  days: readonly PlanDayLite[],
): Promise<boolean> => {
  const yesterday = addDays(date, -1);
  if (!plannedWorkoutOn(days, yesterday)) return false;
  const rows = await db
    .select({ localDate: attendanceDay.localDate, workoutDone: attendanceDay.workoutDone })
    .from(attendanceDay)
    .where(and(eq(attendanceDay.userId, userId), lte(attendanceDay.localDate, yesterday)))
    .orderBy(desc(attendanceDay.localDate))
    .limit(1);
  const last = rows[0];
  return isMissedYesterday({
    plannedYesterday: true,
    workoutDoneYesterday: last?.localDate === yesterday ? last.workoutDone : false,
    knownBeforeToday: Boolean(last),
  });
};
