import { useEffect, useRef, useState } from "react";
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { EASE, SPRING, VOLT_MOTION as M, voltHop } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

import { VOLT_ART } from "./volt-assets";
import { POSE_META, type VoltPose } from "./volt-poses";

export type VoltProps = {
  readonly pose?: VoltPose;
  /** Height and width in pt (square art). Keep ≤ 240. */
  readonly size?: number;
  /** Change this number to make Volt hop once (set logged, goal ticked). */
  readonly bump?: number;
  /** Stop the breathing loop (screen unfocused, sheet covering Volt). */
  readonly paused?: boolean;
  /** Set when Volt is the only content (empty state); otherwise Volt is decorative. */
  readonly spoken?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
};

const inOut = Easing.bezier(...EASE.inOut);
const out = Easing.bezier(...EASE.out);

/**
 * Volt the trainer (spec r5-revamp §6). One transparent WebP per pose, animated with
 * transforms only: calm poses breathe, a pose change squashes, swaps the image and
 * stretches back, and `bump` hops once. Reduced motion: the pose swaps with no movement.
 */
export const Volt = ({ pose = "idle", size = 120, bump = 0, paused = false, spoken = false, style, testID }: VoltProps) => {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState<VoltPose>(pose);
  const sx = useSharedValue(1);
  const sy = useSharedValue(1);
  const y = useSharedValue(0);
  const firstBump = useRef(bump);
  // AMI-231: the pose the parent wants now, and whether a squash is mid-flight. A→B→A inside the
  // squash used to land on B (stale callback) and stop the breathing.
  const latest = useRef(pose);
  const swapping = useRef(false);
  const hop = voltHop(size);

  /** JS side of the swap point: always the latest pose, never the one the squash started for. */
  const land = () => {
    swapping.current = false;
    setShown(latest.current);
  };

  const jump = () => {
    y.value = withSequence(withTiming(-hop, { duration: M.hopUpMs, easing: out }), withSpring(0, SPRING.bouncy));
  };

  // Pose swap: squash, change the image at the lowest point, stretch, settle.
  useEffect(() => {
    latest.current = pose;
    if (pose === shown) {
      // Back to the shown pose before the swap point: drop the squash (its callback gets done=false).
      if (swapping.current) {
        swapping.current = false;
        cancelAnimation(sx);
        cancelAnimation(sy);
        sx.value = withSpring(1, SPRING.bouncy);
        sy.value = withSpring(1, SPRING.bouncy);
      }
      return;
    }
    if (reduced) {
      setShown(pose);
      return;
    }
    swapping.current = true;
    cancelAnimation(sx);
    cancelAnimation(sy);
    sx.value = withSequence(
      withTiming(M.squash.scaleX, { duration: M.squash.ms, easing: out }),
      withTiming(M.stretch.scaleX, { duration: M.stretch.ms, easing: out }),
      withSpring(1, SPRING.bouncy),
    );
    sy.value = withSequence(
      withTiming(M.squash.scaleY, { duration: M.squash.ms, easing: out }, (done) => {
        if (done) runOnJS(land)();
      }),
      withTiming(M.stretch.scaleY, { duration: M.stretch.ms, easing: out }),
      withSpring(1, SPRING.bouncy),
    );
    // Interrupted before the swap point: still land on the right pose.
    const id = setTimeout(land, M.squash.ms + M.stretch.ms);
    if (POSE_META[pose].hopsOnEnter) jump();
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pose, reduced]);

  // Breathing loop for calm poses, only while visible and settled on that pose.
  useEffect(() => {
    const breathe = !reduced && !paused && pose === shown && POSE_META[shown].breathes;
    if (!breathe) return;
    const half = M.breathe.cycleMs / 2;
    sy.value = withRepeat(withTiming(M.breathe.scaleY, { duration: half, easing: inOut }), -1, true);
    sx.value = withRepeat(withTiming(M.breathe.scaleX, { duration: half, easing: inOut }), -1, true);
    return () => {
      cancelAnimation(sx);
      cancelAnimation(sy);
      sx.value = withTiming(1, { duration: 120 });
      sy.value = withTiming(1, { duration: 120 });
    };
  }, [reduced, paused, pose, shown, sx, sy]);

  useEffect(() => {
    if (bump === firstBump.current || reduced) return;
    firstBump.current = bump;
    jump();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bump, reduced]);

  const body = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }, { scaleX: sx.value }, { scaleY: sy.value }],
  }));

  return (
    <View
      testID={testID}
      accessible={spoken}
      accessibilityRole={spoken ? "image" : undefined}
      accessibilityLabel={spoken ? POSE_META[shown].label : undefined}
      accessibilityElementsHidden={!spoken}
      importantForAccessibility={spoken ? "yes" : "no-hide-descendants"}
      style={[{ width: size, height: size }, style]}
    >
      <Animated.View style={[styles.fill, styles.feet, body]}>
        <Image source={VOLT_ART[shown]} resizeMode="contain" fadeDuration={0} style={styles.fill} />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  fill: { width: "100%", height: "100%" },
  // Squash and stretch pivot on the feet, so Volt stays planted.
  feet: { transformOrigin: "50% 100%" },
});
