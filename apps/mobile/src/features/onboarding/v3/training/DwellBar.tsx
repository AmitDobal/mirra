import { useEffect, useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { tone } from "@/theme/r5";

type Props = {
  /** Time until the screen moves on. */
  readonly ms: number;
  /** False = an empty static track (reduced motion, screen reader, screen not focused). */
  readonly running: boolean;
};

const H = 4;

/**
 * Shows that a screen moves on by itself: a thin bar that fills over the real wait (a
 * running timer, so linear). Only a translateX inside a clipped track animates. Decorative.
 */
export const DwellBar = ({ ms, running }: Props) => {
  const [width, setWidth] = useState(0);
  const p = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(p);
    p.value = 0;
    if (running) p.value = withTiming(1, { duration: ms, easing: Easing.linear });
  }, [running, ms, p]);

  const fill = useAnimatedStyle(() => ({ transform: [{ translateX: (p.value - 1) * width }] }));
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={onLayout}
      style={styles.track}
    >
      {width > 0 ? <Animated.View style={[styles.fill, fill]} /> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  track: { height: H, overflow: "hidden", borderRadius: H / 2, backgroundColor: tone.field },
  fill: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: H / 2,
    backgroundColor: tone.accent,
  },
});
