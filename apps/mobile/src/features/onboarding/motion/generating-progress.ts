/**
 * S11c generating progress (AMI-190, AMI-197). Pure: no RN imports.
 *
 * Real job state picks the step (profile save → job queued → job running → plan ready);
 * time inside a step only eases the bar toward that step's ceiling, never past it, so the
 * bar cannot claim "done" before the plan is. The status line follows the same phase.
 * The `volt-think` loop is ambient and drives nothing.
 */

export type GenPhase = "saving" | "queued" | "running" | "ready";

export const GEN_STEPS = 4;

/** Minimum time on screen so the moment reads (unchanged from S11). */
export const GEN_MIN_MS = 2600;
/** Bar fills to 100 % before the week-reveal replace (smooth hand-off). */
export const HANDOFF_MS = 450;
/** Ease constant for the in-step creep. */
const CREEP_TAU_MS = 2200;

const BANDS: Record<GenPhase, { readonly step: number; readonly from: number; readonly to: number }> = {
  saving: { step: 1, from: 4, to: 22 },
  queued: { step: 2, from: 22, to: 72 },
  running: { step: 3, from: 72, to: 94 },
  ready: { step: 4, from: 100, to: 100 },
};

/**
 * `jobStatus` = plan-store job for this run (null before POST /plans/generate returns).
 * `ready` = the screen has a plan (API or local fallback).
 */
export const phaseFrom = (jobStatus: string | null | undefined, ready: boolean): GenPhase => {
  if (ready) return "ready";
  if (jobStatus === "running" || jobStatus === "done" || jobStatus === "succeeded") return "running";
  if (jobStatus === "queued") return "queued";
  return "saving";
};

export type GenProgress = { readonly step: number; readonly percent: number };

/** Step + percent for a phase after `msInPhase` in it. Monotonic in time, capped per step. */
export const progressFor = (phase: GenPhase, msInPhase: number): GenProgress => {
  const band = BANDS[phase];
  const t = Math.max(0, msInPhase);
  const eased = 1 - Math.exp(-t / CREEP_TAU_MS);
  return { step: band.step, percent: Math.round(band.from + (band.to - band.from) * eased) };
};

/** Never let the bar move backwards when phases arrive out of order. */
export const keepMonotonic = (prev: GenProgress, next: GenProgress): GenProgress => ({
  step: Math.max(prev.step, next.step),
  percent: Math.max(prev.percent, next.percent),
});

/** Status line for the job phase: save, queued, running; ready keeps the running line. */
export const statusForPhase = (phase: GenPhase): 0 | 1 | 2 =>
  phase === "saving" ? 0 : phase === "queued" ? 1 : 2;

/** Wait before replacing with week-reveal: the S11 minimum, and always room for the 100 % fill. */
export const handoffDelay = (elapsedMs: number): number =>
  Math.max(HANDOFF_MS, GEN_MIN_MS - Math.max(0, elapsedMs));
