/**
 * S12c week reveal view model (AMI-191). Pure: generated week (or the user's picked days when
 * the plan has not loaded) → 7 day pills, the first workout as the lime hero, the next two as
 * rows. No invented workouts: without a plan the cards stay empty.
 */
import { weekCopy } from "@/content/onboarding-v3/week";

import type { OnboardingWeekPlan } from "./types";

export type WeekPill = { readonly letter: string; readonly tag: string; readonly lift: boolean };
export type WeekHero = { readonly day: string; readonly title: string; readonly meta: string };
export type WeekRow = { readonly id: string; readonly title: string; readonly mins: string };
export type WeekRevealView = {
  readonly days: readonly WeekPill[];
  readonly hero: WeekHero | null;
  readonly rows: readonly WeekRow[];
};

const pill = (i: number, lift: boolean): WeekPill => ({
  letter: weekCopy.letters[i] ?? "",
  tag: lift ? weekCopy.tag.lift : weekCopy.tag.rest,
  lift,
});

/** Monday-first weekday index (0..6) for an ISO date. */
const weekdayOf = (iso: string): number => (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7;

export const buildWeekRevealView = (
  plan: OnboardingWeekPlan | null,
  trainingDays: readonly boolean[],
): WeekRevealView => {
  if (!plan || plan.days.length !== 7) {
    return { days: Array.from({ length: 7 }, (_, i) => pill(i, Boolean(trainingDays[i]))), hero: null, rows: [] };
  }
  const days = [...plan.days].sort((a, b) => a.dayIndex - b.dayIndex);
  const lifts = days.filter((d) => d.kind === "lift" || Boolean(d.workout));
  const ordered = lifts.flatMap((d) => {
    const w = d.workout ?? plan.workouts.find((x) => x.id === d.workoutId);
    return w ? [{ day: d, w }] : [];
  });
  const first = ordered[0] ?? null;
  return {
    days: days.map((d, i) => pill(i, d.kind === "lift" || Boolean(d.workout))),
    hero: first
      ? {
          day: weekCopy.weekdays[weekdayOf(first.day.date)] ?? "",
          title: first.w.title,
          meta: weekCopy.meta(first.w.durationMin, first.w.exercises.length),
        }
      : null,
    rows: ordered.slice(1, 3).map(({ w }) => ({ id: w.id, title: w.title, mins: weekCopy.mins(w.durationMin) })),
  };
};
