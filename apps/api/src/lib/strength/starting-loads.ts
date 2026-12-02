/**
 * AMI-188: onboarding strength baseline (S06c) → first-week working loads.
 * Starting load = 72.5 % of the Epley e1RM (middle of the 70–75 % band), to the nearest plate step.
 * Baseline only seeds loads; strength tiers still come from logged sets.
 */
import type { StrengthBaselineEntry, StrengthBaselineLift } from "@mirra/contracts";

import { e1rm } from "./e1rm";
import { KG_PER_LB } from "./next-target";

export const START_SHARE = 0.725;
/** Smallest metric jump with 1.25 kg plates. */
export const PLATE_STEP_KG = 2.5;
export const PLATE_STEP_LB = 5;

export type StartingLoad = { lift: StrengthBaselineLift; kg: number };

const nearest = (value: number, step: number): number => Math.max(step, Math.round(value / step) * step);

/** One load per lift (last entry wins), in input order. */
export const startingLoads = (baseline: readonly StrengthBaselineEntry[]): StartingLoad[] => {
  const byLift = new Map<StrengthBaselineLift, StartingLoad>();
  for (const b of baseline) {
    if (!(b.weightKg > 0) || !(b.reps >= 1)) continue;
    byLift.set(b.lift, { lift: b.lift, kg: nearest(e1rm(b.weightKg, b.reps) * START_SHARE, PLATE_STEP_KG) });
  }
  return [...byLift.values()];
};

const fmt = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** Display text for a cue: kg to 2.5, or lb to 5 for imperial users. */
export const loadText = (kg: number, units?: string | null): string =>
  units === "imperial" ? `${fmt(nearest(kg / KG_PER_LB, PLATE_STEP_LB))} lb` : `${fmt(kg)} kg`;

/** Envelope form (`profile.startingLoads`, string[]): "bench_press 72.5 kg". Always kg. */
export const startingLoadStrings = (loads: readonly StartingLoad[]): string[] =>
  loads.map((l) => `${l.lift} ${fmt(l.kg)} kg`);
