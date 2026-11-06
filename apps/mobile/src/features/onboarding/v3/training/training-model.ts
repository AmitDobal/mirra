/**
 * TRAINING section view models (AMI-196): strength baseline (one lift on screen), session
 * ring tiles and the R4 week give-back. Pure.
 */
import { reflectCopy } from "@/content/onboarding-v3/reflect";

import { baselineRow, startRow, upsertBaseline } from "../../quiz-v2-model";
import type {
  BaselineLiftId,
  OnboardingAnswers,
  SessionMinutes,
  StrengthBaselineRow,
  WeightUnit,
} from "../../types";

export const SESSION_MINUTES: readonly SessionMinutes[] = [20, 30, 45, 60];

/** Ring fill for a session tile (Stitch s08d): share of the longest option. */
export const sessionArc = (minutes: number): number => Math.max(0, Math.min(1, minutes / 60));

/** The row the steppers show: the saved one, else round plate numbers for the lift. */
export const baselineShown = (
  rows: readonly StrengthBaselineRow[] | null,
  lift: BaselineLiftId,
  unit: WeightUnit,
): StrengthBaselineRow => baselineRow(rows, lift) ?? startRow(lift, unit);

/**
 * `Next` with nothing saved keeps what the user sees on screen (the steppers always show a
 * value); saved rows go through unchanged. `Not sure` sends null instead.
 */
export const baselineOnNext = (
  rows: readonly StrengthBaselineRow[] | null,
  lift: BaselineLiftId,
  unit: WeightUnit,
): StrengthBaselineRow[] => (rows?.length ? [...rows] : upsertBaseline(null, startRow(lift, unit)));

/** First lift with a saved row, so Back shows the user's own lift. */
export const baselineStartLift = (rows: readonly StrengthBaselineRow[] | null): BaselineLiftId =>
  rows?.[0]?.lift ?? "bench_press";

export type WeekView = {
  readonly minutes: number;
  /** Big number unit line ("min a week"), split so the number can be display type. */
  readonly unit: string;
  readonly line: string;
  readonly a11y: string;
};

/** R4: days × minutes, per Stitch s08r ("180" + "min a week" · "4 workouts, 45 min each."). */
export const weekView = (a: Pick<OnboardingAnswers, "trainingDays" | "sessionMinutes">): WeekView => {
  const days = a.trainingDays.filter(Boolean).length;
  const minutes = days * a.sessionMinutes;
  const big = reflectCopy.week.big(minutes);
  const line = reflectCopy.week.line(days, a.sessionMinutes);
  return { minutes, unit: big.replace(`${minutes}`, "").trim(), line, a11y: `${big}. ${line}` };
};
