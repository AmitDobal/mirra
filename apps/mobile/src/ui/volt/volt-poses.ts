/**
 * Volt the trainer: pose vocabulary (spec r5-revamp §6). Pure, no React Native imports.
 * Art lives in `assets/volt/volt-<pose>.webp` (512 px square, transparent, 2x of the
 * largest 240 pt slot); `volt-assets.ts` maps a pose to its file.
 */

export const VOLT_POSES = ["idle", "cheer", "push", "rest", "celebrate", "think", "sad"] as const;
export type VoltPose = (typeof VOLT_POSES)[number];

type PoseMeta = {
  /** Breathing loop while this pose is held (calm poses only). */
  readonly breathes: boolean;
  /** Hop once when this pose arrives. */
  readonly hopsOnEnter: boolean;
  /** What VoiceOver says when Volt is the only content (empty states). */
  readonly label: string;
};

export const POSE_META: Record<VoltPose, PoseMeta> = {
  idle: { breathes: true, hopsOnEnter: false, label: "Volt, your coach" },
  cheer: { breathes: false, hopsOnEnter: true, label: "Volt cheering" },
  push: { breathes: false, hopsOnEnter: false, label: "Volt counting your set" },
  rest: { breathes: true, hopsOnEnter: false, label: "Volt resting" },
  celebrate: { breathes: false, hopsOnEnter: true, label: "Volt celebrating" },
  think: { breathes: true, hopsOnEnter: false, label: "Volt thinking" },
  sad: { breathes: true, hopsOnEnter: false, label: "Volt missed you" },
};

/** Product events that change Volt. One mapping, so every screen reacts the same way. */
export type VoltEvent =
  | "screen-idle"
  | "set-active"
  | "set-logged"
  | "rest-timer"
  | "workout-done"
  | "goal-hit"
  | "ai-working"
  | "missed-day"
  | "streak-kept"
  | "empty-list";

const EVENT_POSE: Record<VoltEvent, VoltPose> = {
  "screen-idle": "idle",
  "set-active": "push",
  "set-logged": "cheer",
  "rest-timer": "rest",
  "workout-done": "celebrate",
  "goal-hit": "celebrate",
  "ai-working": "think",
  "missed-day": "sad",
  "streak-kept": "cheer",
  "empty-list": "idle",
};

export const poseForEvent = (event: VoltEvent): VoltPose => EVENT_POSE[event];

/** Unknown strings (old stored state, server values) fall back to idle. */
export const toPose = (value: unknown): VoltPose =>
  typeof value === "string" && (VOLT_POSES as readonly string[]).includes(value) ? (value as VoltPose) : "idle";

/** Today's Volt from the day's state. Order matters: the win beats everything, then the miss. */
export const todayPose = (s: {
  readonly workoutDone: boolean;
  readonly hasWorkout: boolean;
  readonly missedYesterday: boolean;
}): VoltPose => {
  if (s.workoutDone) return "celebrate";
  if (s.missedYesterday) return "sad";
  if (!s.hasWorkout) return "rest";
  return "idle";
};
