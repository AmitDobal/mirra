import type { VoltPose } from "@/ui/volt/volt-poses";

/**
 * Live workout view rules (spec r5-revamp §7.3 Live workout). Pure, no React Native imports.
 */

export type LiveVoltInput = {
  /** A set was logged in the last moment (short cheer). */
  readonly cheering: boolean;
  readonly paused: boolean;
  /** The rest countdown is running. */
  readonly resting: boolean;
};

/** Volt in the HUD: cheer on a logged set, rest while the ring counts, push while a set is due. */
export const livePose = ({ cheering, paused, resting }: LiveVoltInput): VoltPose => {
  if (cheering) return "cheer";
  if (paused) return "idle";
  return resting ? "rest" : "push";
};

/** How long Volt cheers after a logged set before he settles into the rest pose. */
export const CHEER_MS = 900;

/**
 * Workout progress 0..1 for the header bar: finished exercises plus the share of the
 * current one. Moves on every logged set. Bad input is clamped.
 */
export const liveProgress = (i: {
  readonly exerciseIndex: number;
  readonly exerciseCount: number;
  readonly setsDone: number;
  readonly setsTotal: number;
}): number => {
  const count = Number.isFinite(i.exerciseCount) && i.exerciseCount > 0 ? i.exerciseCount : 0;
  if (!count) return 0;
  const index = Math.max(0, Math.min(count - 1, Number.isFinite(i.exerciseIndex) ? i.exerciseIndex : 0));
  const total = Number.isFinite(i.setsTotal) && i.setsTotal > 0 ? i.setsTotal : 0;
  const done = total ? Math.max(0, Math.min(total, Number.isFinite(i.setsDone) ? i.setsDone : 0)) : 0;
  return Math.max(0, Math.min(1, (index + (total ? done / total : 0)) / count));
};

/** Ring diameter: smaller on short phones (iPhone SE) so Log set stays on screen. */
export const ringSize = (windowHeight: number): number =>
  Number.isFinite(windowHeight) && windowHeight < 700 ? 104 : 132;

/** `12:04`; bad input reads `00:00`. */
export const formatClock = (sec: number): string => {
  const s = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
  const mm = Math.floor(s / 60).toString().padStart(2, "0");
  const ss = (s % 60).toString().padStart(2, "0");
  return `${mm}:${ss}`;
};
