import { useIsFocused } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { MOTION_CLIPS } from "@/motion/clips.generated";
import { Volt, VOLT_SIZES, type VoltGoal, type VoltState } from "@/features/volt";
import { voltBodyFrame, voltBox } from "@/features/volt/volt-geometry";
import { MotionClip } from "@/ui/motion";

const CELEBRATE = MOTION_CLIPS["volt-celebrate"];
const BODY = voltBodyFrame(VOLT_SIZES.md);
const BOX = voltBox(VOLT_SIZES.md);
/** Stitch s12c / s43c: 48 × 60 body + 6 pt gap + 6 pt shadow. */
const SLOT_H = Math.round(BODY.height + 12);

type Props = {
  readonly state: VoltState;
  readonly goal?: VoltGoal | null;
  /** Bump to replay `state` (e.g. cheer on arrival). */
  readonly trigger?: number;
  /** Commit run token: non-null mounts `volt-celebrate` over Volt; null = live Volt only. */
  readonly celebrate: number | null;
  /** Fired once per run on the clip's last frame (or the poster hold), after the live hand-off. */
  readonly onCelebrateEnd?: (token: number) => void;
  readonly reducedMotion: boolean;
};

/**
 * Quiz-spot Volt drawn in the screen row (Stitch s12c / s43c: 20 pt left, bubble 12 pt right).
 * The live `<Volt>` box (rings, glow) overflows the 48 pt body slot. On commit the HF
 * `volt-celebrate` clip covers the same box (same 120 u geometry), the live Volt hides under
 * it, and on the clip's last frame (idle t=0) the live Volt shows again in idle; the clip
 * unmounts one frame later, so the hand-off has no pop (arch §4.3).
 */
export const VoltSpot = ({ state, goal = null, trigger = 0, celebrate, onCelebrateEnd, reducedMotion }: Props) => {
  const focused = useIsFocused();
  const [clipToken, setClipToken] = useState<number | null>(null);
  /** Run whose clip already handed back to the live Volt, and a replay counter for it. */
  const [handed, setHanded] = useState<{ token: number; n: number } | null>(null);
  const endRef = useRef(onCelebrateEnd);
  endRef.current = onCelebrateEnd;

  useEffect(() => {
    setClipToken(celebrate);
  }, [celebrate]);

  const handleEnd = () => {
    const token = clipToken;
    if (token === null) return;
    // Live Volt back in idle at t=0 under the clip's last frame, then drop the clip next frame.
    setHanded((h) => ({ token, n: (h?.n ?? 0) + 1 }));
    requestAnimationFrame(() => {
      setClipToken((cur) => (cur === token ? null : cur));
      endRef.current?.(token);
    });
  };

  const clipOn = clipToken !== null;
  const hidden = clipOn && handed?.token !== clipToken;
  // During and after the celebrate run the live Volt rests in idle (the clip's end pose).
  const liveState: VoltState = clipOn || handed ? "idle" : state;

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={styles.slot}
    >
      <View style={styles.box}>
        <Volt
          state={liveState}
          goal={goal}
          size="md"
          trigger={trigger + (handed?.n ?? 0)}
          reducedMotion={reducedMotion}
          paused={!focused}
          style={hidden ? styles.hidden : undefined}
        />
      </View>
      {clipOn ? (
        <View style={styles.box}>
          <MotionClip
            key={clipToken}
            source={CELEBRATE.source}
            poster={CELEBRATE.poster}
            aspect={1}
            loop={false}
            bg="surface"
            contentFit="contain"
            onEnd={handleEnd}
          />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  slot: { width: Math.round(BODY.width), height: SLOT_H },
  box: { position: "absolute", left: -BODY.left, top: -BODY.top, width: BOX, height: BOX },
  hidden: { opacity: 0 },
});
