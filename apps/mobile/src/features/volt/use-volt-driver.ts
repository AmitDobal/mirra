import { useEffect, useRef, useState } from "react";
import {
  Easing,
  ReduceMotion,
  cancelAnimation,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnUI } from "react-native-worklets";

import { haptics } from "@/lib/haptics";

import {
  ENTER_MS,
  RETURN_MS,
  VOLT_IDLE,
  type VoltGoal,
  type VoltMachine,
  type VoltState,
  clipFor,
  react,
  reducedPoseTime,
  settle,
  settleAfterMs,
} from "./volt-machine";
import { type Pose, clipIndex, mixPose, poseAt } from "./volt-pose";
import { VOLT_SPEC } from "./volt-spec";

const LOOK = VOLT_SPEC.geometry.eyes;
const LOOK_MS = 220;
/** Reduced motion is handled by the driver (static poses); Reanimated must not skip the clock. */
const NEVER = ReduceMotion.Never;

export type VoltDriverInput = {
  readonly state: VoltState;
  readonly goal: VoltGoal | null;
  /** Any change replays `state` (e.g. a second cheer). */
  readonly trigger: number;
  readonly reduced: boolean;
  readonly paused: boolean;
  /** Eye direction, -1..1 per axis; null = follow the clip. */
  readonly look: { x: number; y: number } | null;
  readonly onChange?: (m: VoltMachine) => void;
};

/**
 * Runs the machine on JS (one render per state change) and the clip clock on the UI
 * thread. Shared values: clock, mix, cur, frozen, lookX, lookY + derived pose (7).
 */
export const useVoltDriver = (input: VoltDriverInput): SharedValue<Pose> => {
  const { state, goal, trigger, reduced, paused, look, onChange } = input;
  const [machine, setMachine] = useState<VoltMachine>(VOLT_IDLE);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const clock = useSharedValue(0);
  const mix = useSharedValue(1);
  const cur = useSharedValue(clipIndex("idle"));
  const frozen = useSharedValue<Pose>(poseAt(clipIndex("idle"), 0));
  const lookX = useSharedValue(0);
  const lookY = useSharedValue(0);

  const pose = useDerivedValue<Pose>(() => {
    const live = poseAt(cur.value, clock.value);
    const p = mixPose(frozen.value, live, mix.value);
    const out = { ...p };
    out.lookX = Math.max(-LOOK.lookMaxX, Math.min(LOOK.lookMaxX, p.lookX + lookX.value));
    out.lookY = Math.max(-LOOK.lookMaxY, Math.min(LOOK.lookMaxY, p.lookY + lookY.value));
    return out;
  });

  // Inputs -> machine (same-frame priority lives in `react`).
  useEffect(() => {
    setMachine((m) => react(m, state, Date.now(), goal));
  }, [state, goal, trigger]);

  // One-shots settle back to idle; the timer carries its token, stale ones are dropped.
  useEffect(() => {
    onChangeRef.current?.(machine);
    if (machine.state === "celebrate") haptics.success();
    const after = settleAfterMs(machine.state, machine.goal);
    if (after === null) return;
    const token = machine.token;
    const id = setTimeout(() => setMachine((m) => settle(m, token)), after);
    return () => clearTimeout(id);
  }, [machine]);

  // Machine -> UI-thread clock. Crossfades from whatever pose is on screen.
  useEffect(() => {
    const clip = clipFor(machine.state, machine.goal);
    const idx = clipIndex(clip);
    const { duration, loop } = VOLT_SPEC.states[clip];
    const fadeMs = machine.state === "idle" ? RETURN_MS : ENTER_MS;
    const staticT = reduced ? reducedPoseTime(clip) : -1;
    const run = paused && !reduced ? 0 : 1;
    scheduleOnUI(() => {
      "worklet";
      cancelAnimation(clock);
      cancelAnimation(mix);
      frozen.value = pose.value;
      cur.value = idx;
      if (staticT >= 0) {
        clock.value = staticT;
        mix.value = 1;
        return;
      }
      clock.value = 0;
      mix.value = 0;
      mix.value = withTiming(1, { duration: fadeMs, easing: Easing.out(Easing.cubic), reduceMotion: NEVER });
      if (!run) return;
      const once = withTiming(duration, { duration: duration * 1000, easing: Easing.linear, reduceMotion: NEVER });
      clock.value = loop ? withRepeat(once, -1, false, undefined, NEVER) : once;
    });
  }, [machine, reduced, paused, clock, mix, cur, frozen, pose]);

  // Eye direction override.
  useEffect(() => {
    const tx = (look?.x ?? 0) * LOOK.lookMaxX;
    const ty = (look?.y ?? 0) * LOOK.lookMaxY;
    lookX.value = reduced ? tx : withTiming(tx, { duration: LOOK_MS, easing: Easing.out(Easing.cubic), reduceMotion: NEVER });
    lookY.value = reduced ? ty : withTiming(ty, { duration: LOOK_MS, easing: Easing.out(Easing.cubic), reduceMotion: NEVER });
  }, [look?.x, look?.y, reduced, lookX, lookY]);

  return pose;
};
