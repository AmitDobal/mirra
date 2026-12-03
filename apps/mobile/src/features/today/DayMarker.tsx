import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { radii, tone } from "@/theme/r5";
import { DUR } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

import { FlameIcon } from "./FlameIcon";
import type { DayMarker as Marker } from "./week-strip-model";

/** The slot is 6 pt tall whatever it shows, so the week strip never changes height. */
const SLOT = 6;
const DOT = 6;
/** The flame is centred on the slot and spills 2 pt above and below it. */
const FLAME = 10;

type Props = {
  readonly marker: Marker;
};

/** Week-strip marker: streak flame for a finished workout, muted dot for a planned one. */
export const DayMarker = ({ marker }: Props) => {
  const reduced = useReducedMotion();
  const visible = marker !== "none";
  const opacity = useSharedValue(visible ? 1 : 0);

  // A day gains its flame when the workout is saved: fade in, never pop.
  useEffect(() => {
    opacity.value = withTiming(visible ? 1 : 0, { duration: reduced ? 0 : DUR.quick });
  }, [opacity, visible, reduced]);

  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.slot}>
      <Animated.View style={[styles.center, fade]}>
        {marker === "flame" ? <FlameIcon size={FLAME} /> : marker === "dot" ? <View style={styles.dot} /> : null}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  slot: { height: SLOT, width: FLAME, alignItems: "center", justifyContent: "center", overflow: "visible" },
  // The marker is a badge on its own day cell, not page content.
  center: {
    position: "absolute",
    top: (SLOT - FLAME) / 2,
    left: 0,
    width: FLAME,
    height: FLAME,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: { width: DOT, height: DOT, borderRadius: radii.pill, backgroundColor: tone.textMuted },
});
