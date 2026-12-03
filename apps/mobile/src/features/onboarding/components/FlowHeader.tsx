import { ChevronLeft } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";

import { grid, layout, radii, tone } from "@/theme/r5";
import { useReducedMotion } from "@/ui/motion";
import { DUR, EASE } from "@/ui/motion/motion-tokens";

import { flowProgress, headerA11yLabel, type HeaderSectionId, type SectionInput } from "./flow-header-model";

type FlowHeaderProps = {
  /** 1-based question in the visible flow (spoken only; no visible counter). */
  readonly index: number;
  /** Visible questions for this user (changes when the flow adapts). */
  readonly total: number;
  readonly section: HeaderSectionId;
  /** Kept for callers; the r5 header draws one bar for the whole quiz. */
  readonly sections?: readonly SectionInput[];
  readonly onBack: () => void;
};

const easeOut = Easing.bezier(...EASE.out);
/** The fill starts once the screen's push has mostly landed, so the step is seen. */
const FILL_DELAY_MS = 120;
const BAR = 8;

/**
 * Quiz header (r5 spec §3 L-3, §7.3): one 44 pt row, back button + one progress bar. The
 * bar fills from the previous step to this one when the question arrives (260 ms, a
 * translateX inside a clipped track, so only a transform animates). No visible `n/N`;
 * screen readers hear "Question n of N, Section".
 */
export const FlowHeader = ({ index, total, section, onBack }: FlowHeaderProps) => {
  const reduced = useReducedMotion();
  const to = flowProgress(index, total);
  const [width, setWidth] = useState(0);
  const p = useSharedValue(reduced ? to : flowProgress(index - 1, total));

  useEffect(() => {
    p.value = reduced ? to : withDelay(FILL_DELAY_MS, withTiming(to, { duration: DUR.enter, easing: easeOut }));
  }, [to, reduced, p]);

  const fill = useAnimatedStyle(() => ({ transform: [{ translateX: (p.value - 1) * width }] }));
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={onBack}
        style={({ pressed }) => [styles.back, pressed ? styles.pressed : null]}
      >
        <ChevronLeft color={tone.text} size={22} />
      </Pressable>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={headerA11yLabel(index, total, section)}
        accessibilityValue={{ min: 0, max: total, now: Math.min(index, total) }}
        onLayout={onLayout}
        style={styles.track}
      >
        {width > 0 ? <Animated.View style={[styles.fill, fill]} /> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { minHeight: layout.tapMin, flexDirection: "row", alignItems: "center", gap: grid.x4 },
  back: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  pressed: { opacity: 0.7 },
  track: { flex: 1, height: BAR, overflow: "hidden", borderRadius: BAR / 2, backgroundColor: tone.field },
  fill: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: BAR / 2,
    backgroundColor: tone.accent,
  },
});
