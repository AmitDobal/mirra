import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { color } from "@/theme/tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

/** s52 reticle: 224 pt square (`w-56`), 32 pt rounded corner brackets, 3 pt lime stroke. */
const BOX = 224;
const CORNER = 32;
const INSET = 10;
/** Line sweeps ±TRAVEL around the centre (stays inside the brackets). */
const TRAVEL = BOX / 2 - CORNER;
const SWEEP_MS = 1600;

const PATHS = {
  tl: "M28 3H12C7.02944 3 3 7.02944 3 12V28",
  tr: "M4 3H20C24.9706 3 29 7.02944 29 12V28",
  bl: "M28 29H12C7.02944 29 3 24.9706 3 20V4",
  br: "M4 29H20C24.9706 29 29 24.9706 29 20V4",
} as const;

const POS = {
  tl: { top: 0, left: 0 },
  tr: { top: 0, right: 0 },
  bl: { bottom: 0, left: 0 },
  br: { bottom: 0, right: 0 },
} as const;

/**
 * Corner brackets + one scan line: the screen's only loop (r4 §5). Translate-only, unmounts with
 * the analyzing view so it stops on result. Reduced motion: the line rests at the centre (Stitch).
 */
export const ScanReticle = () => {
  const reduced = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduced) {
      cancelAnimation(t);
      t.value = 0;
      return;
    }
    t.value = -1;
    t.value = withRepeat(withTiming(1, { duration: SWEEP_MS, easing: Easing.inOut(Easing.quad) }), -1, true);
    return () => cancelAnimation(t);
  }, [reduced, t]);
  const line = useAnimatedStyle(() => ({ transform: [{ translateY: t.value * TRAVEL }] }));

  return (
    <View pointerEvents="none" style={styles.box}>
      {(Object.keys(PATHS) as (keyof typeof PATHS)[]).map((k) => (
        <Svg key={k} width={CORNER} height={CORNER} viewBox="0 0 32 32" style={[styles.corner, POS[k]]}>
          <Path d={PATHS[k]} stroke={color.primaryFixed} strokeWidth={3} strokeLinecap="round" fill="none" />
        </Svg>
      ))}
      <Animated.View style={[styles.line, line]} />
    </View>
  );
};

const styles = StyleSheet.create({
  box: { width: BOX, height: BOX, transform: [{ translateY: -16 }] },
  corner: { position: "absolute" },
  line: {
    position: "absolute",
    top: BOX / 2 - 1,
    left: INSET,
    right: INSET,
    height: 2,
    borderRadius: 1,
    backgroundColor: color.primaryFixed,
  },
});
