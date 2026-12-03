import { todayPose, type VoltPose } from "@/ui/volt/volt-poses";

/**
 * Volt's one line on Today (spec r5-revamp §8 Today). Pure. The line says what to do
 * now, in eight words or fewer, and Volt's pose matches it.
 */
export type CoachInput = {
  readonly hasWorkout: boolean;
  readonly workoutDone: boolean;
  /** Planned minutes; 0 when unknown. */
  readonly minutes: number;
  /** The user skipped yesterday's planned session (false until the API reports it). */
  readonly missedYesterday?: boolean;
};

export type CoachLine = {
  readonly pose: VoltPose;
  readonly line: string;
};

export const COACH_LINE_MAX_WORDS = 8;

export const todayCoach = ({ hasWorkout, workoutDone, minutes, missedYesterday = false }: CoachInput): CoachLine => {
  const pose = todayPose({ hasWorkout, workoutDone, missedYesterday });
  if (pose === "celebrate") return { pose, line: "Done for today. Strong work" };
  if (pose === "sad") {
    // A missed day followed by a rest day: no session to "fix it" with, so say what is true.
    return { pose, line: hasWorkout ? "Missed yesterday. Today we fix it" : "Missed yesterday. Rest, then we go" };
  }
  if (pose === "rest") return { pose, line: "Rest day. Eat well, sleep early" };
  const mins = Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes) : 0;
  return { pose, line: mins ? `${mins} minutes. No excuses` : "Your session is ready" };
};

/** Hero sub line: numbers first (`45 min · 11 sets`). Null on a rest day with no numbers. */
export const heroStats = (minutes: number, totalSets: number): string | null => {
  const parts: string[] = [];
  if (Number.isFinite(minutes) && minutes > 0) parts.push(`${Math.round(minutes)} min`);
  if (Number.isFinite(totalSets) && totalSets > 0) parts.push(`${Math.round(totalSets)} sets`);
  return parts.length ? parts.join(" · ") : null;
};
