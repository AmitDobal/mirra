/**
 * S11b generating progress (AMI-190). Pure: no RN imports.
 *
 * Real job state picks the step (profile save → job queued → job running → plan ready);
 * time inside a step only eases the bar toward that step's ceiling, never past it, so the
 * bar cannot claim "done" before the plan is. The video loop is ambient and drives nothing.
 */
import type { EquipmentId } from "../types";

export type GenPhase = "saving" | "queued" | "running" | "ready";

export const GEN_STEPS = 4;

/** Status line rotation (existing S11 cadence). */
export const STATUS_ROTATE_MS = 1500;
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

/** Status line for the elapsed time (cycles through the goal's lines). */
export const statusIndex = (elapsedMs: number, count: number): number =>
  count <= 0 ? 0 : Math.floor(Math.max(0, elapsedMs) / STATUS_ROTATE_MS) % count;

/** Wait before replacing with week-reveal: the S11 minimum, and always room for the 100 % fill. */
export const handoffDelay = (elapsedMs: number): number =>
  Math.max(HANDOFF_MS, GEN_MIN_MS - Math.max(0, elapsedMs));

/** S11b equipment chip: first two picks in label order, then "+n"; none → fallback. */
export const equipmentChipLabel = (
  picked: readonly EquipmentId[],
  options: readonly { readonly id: EquipmentId; readonly label: string }[],
  copy: { readonly joiner: string; readonly more: (n: number) => string; readonly fallback: string },
): string => {
  const labels = options.filter((o) => picked.includes(o.id)).map((o) => o.label);
  if (labels.length === 0) return copy.fallback;
  const head = labels.slice(0, 2).join(copy.joiner);
  return labels.length > 2 ? `${head} ${copy.more(labels.length - 2)}` : head;
};

/** S11b day chips from the schedule answer (Mon-first booleans). */
export const dayChips = (
  trainingDays: readonly boolean[],
  letters: readonly string[],
): { readonly letter: string; readonly lift: boolean }[] =>
  letters.map((letter, i) => ({ letter, lift: trainingDays[i] === true }));
