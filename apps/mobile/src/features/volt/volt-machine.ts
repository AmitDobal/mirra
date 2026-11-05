/**
 * Volt state machine (pure, arch onboarding-v3-volt §4.2). `idle` and `think` hold;
 * `cheer`, `celebrate`, `nudge` are one-shots that settle back to `idle`. Every
 * transition bumps `token`; late callbacks carry their token and are dropped when stale.
 * Two requests inside one frame keep the higher priority (celebrate > cheer > nudge > think > idle).
 */
import { type VoltClip, clipDuration } from "./volt-pose";
import { VOLT_SPEC } from "./volt-spec";

export const VOLT_STATES = ["idle", "cheer", "think", "celebrate", "nudge"] as const;
export type VoltState = (typeof VOLT_STATES)[number];

/** Onboarding goal ids (`@mirra/contracts` onboarding goal enum). */
export type VoltGoal = "lose_fat" | "build_muscle" | "recomp" | "performance" | "consistent";

export type VoltMachine = {
  readonly state: VoltState;
  readonly goal: VoltGoal | null;
  /** Bumped on every accepted transition. */
  readonly token: number;
  /** ms timestamp of the last accepted request (same-frame priority window). */
  readonly at: number;
};

export const FRAME_MS = 16;
/** Crossfade into a new state / back to idle after a one-shot (ms). */
export const ENTER_MS = 120;
export const RETURN_MS = 280;
/** Extra hold on a one-shot's last pose before returning to idle (ms). */
const HOLD_MS: Record<VoltState, number> = { idle: 0, think: 0, cheer: 250, celebrate: 100, nudge: 1400 };

export const VOLT_PRIORITY: Readonly<Record<VoltState, number>> = { idle: 0, think: 1, nudge: 2, cheer: 3, celebrate: 4 };

const GOAL_CLIP: Record<VoltGoal, VoltClip> = {
  lose_fat: "goal-lose-fat",
  build_muscle: "goal-build-muscle",
  recomp: "goal-recomp",
  performance: "goal-strength",
  consistent: "goal-consistency",
};

export const VOLT_IDLE: VoltMachine = { state: "idle", goal: null, token: 0, at: -Infinity };

export const isOneShot = (state: VoltState): boolean =>
  state === "cheer" || state === "celebrate" || state === "nudge";

/** Request a state. Same-frame lower-priority requests are ignored. */
export const react = (m: VoltMachine, state: VoltState, now: number, goal: VoltGoal | null = null): VoltMachine => {
  if (now - m.at < FRAME_MS && VOLT_PRIORITY[state] < VOLT_PRIORITY[m.state]) return m;
  return { state, goal: state === "cheer" ? goal : null, token: m.token + 1, at: now };
};

export const isCurrent = (m: VoltMachine, token: number): boolean => m.token === token;

/** One-shot finished: back to idle, unless a newer transition already happened. */
export const settle = (m: VoltMachine, token: number): VoltMachine => {
  if (!isCurrent(m, token) || !isOneShot(m.state)) return m;
  return { state: "idle", goal: null, token: m.token + 1, at: m.at };
};

/** Spec clip for a state (+ goal flavour on cheer). */
export const clipFor = (state: VoltState, goal: VoltGoal | null = null): VoltClip =>
  state === "cheer" && goal ? GOAL_CLIP[goal] : state;

/** ms from entering `state` until it should settle to idle; null when it holds. */
export const settleAfterMs = (state: VoltState, goal: VoltGoal | null = null): number | null =>
  isOneShot(state) ? Math.round(clipDuration(clipFor(state, goal)) * 1000) + HOLD_MS[state] : null;

/**
 * Reduced motion: the clip time (s) whose pose is the static pose for a state.
 * idle and think show their first frame (think = tilt + eyes up + dots). celebrate
 * settles back to idle in the spec, so it shows the moment its echo ring closes
 * (happy eyes, both rings drawn). Other one-shots show their held end pose.
 */
export const reducedPoseTime = (clip: VoltClip): number => {
  if (clip === "idle" || clip === "think") return 0;
  const { ringFade, ring2 } = VOLT_SPEC.states[clip].tracks;
  // The echo ring closing is the moment both rings are drawn and the eyes still smile.
  return ringFade && ring2 ? ring2[ring2.length - 1][0] : clipDuration(clip);
};
