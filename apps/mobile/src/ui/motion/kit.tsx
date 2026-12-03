import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

import { tone } from "@/theme/r5";

import { DUR, EASE, ENTER, fillFraction, staggerDelay } from "./motion-tokens";
import { useReducedMotion } from "./use-reduced-motion";

const easeOut = Easing.bezier(...EASE.out);

/**
 * Entrance for the nth sibling: rises 12 pt and fades in, 260 ms, 50 ms stagger, first six
 * items. Undefined under reduced motion, so the item renders in its end state.
 */
export const enterAt = (index: number, reduced: boolean) => {
  const delay = staggerDelay(index, reduced);
  if (delay === null) return undefined;
  return FadeInDown.duration(DUR.enter)
    .delay(delay)
    .easing(easeOut)
    .withInitialValues({ opacity: 0, transform: [{ translateY: ENTER.rise }] });
};

type EnterProps = {
  readonly index?: number;
  readonly children: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
};

/** Wrap a screen section: `<Enter index={0}>…</Enter>`. Plays once on mount, never on re-render. */
export const Enter = ({ index = 0, children, style }: EnterProps) => {
  const reduced = useReducedMotion();
  return (
    <Animated.View entering={enterAt(index, reduced)} style={style}>
      {children}
    </Animated.View>
  );
};

type FillProps = {
  readonly value: number;
  readonly target: number;
  readonly tone?: "lime" | "lilac" | "ink";
  /** Track height in pt (default 8). */
  readonly height?: number;
  /** Wait for the section entrance before filling. */
  readonly delayMs?: number;
  readonly accessibilityLabel?: string;
};

const FILL: Record<NonNullable<FillProps["tone"]>, { readonly fill: string; readonly track: string }> = {
  lime: { fill: tone.accent, track: tone.field },
  lilac: { fill: tone.accent2, track: tone.field },
  ink: { fill: tone.onAccent, track: tone.hairlineInk },
};

/**
 * Progress bar. The fill is a full-width bar moved with translateX inside a clipped
 * track, so only a transform animates (no width / layout work per frame).
 */
export const ProgressFill = ({ value, target, tone: t = "lime", height = 8, delayMs = 0, accessibilityLabel }: FillProps) => {
  const reduced = useReducedMotion();
  const fraction = fillFraction(value, target);
  const [width, setWidth] = useState(0);
  const p = useSharedValue(reduced ? fraction : 0);

  useEffect(() => {
    p.value = reduced
      ? fraction
      : withDelay(delayMs, withTiming(fraction, { duration: DUR.settle, easing: easeOut }));
  }, [fraction, reduced, delayMs, p]);

  const fill = useAnimatedStyle(() => ({ transform: [{ translateX: (p.value - 1) * width }] }));
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(fraction * 100) }}
      onLayout={onLayout}
      style={[styles.track, { height, borderRadius: height / 2, backgroundColor: FILL[t].track }]}
    >
      {width > 0 ? (
        <Animated.View style={[styles.fill, { borderRadius: height / 2, backgroundColor: FILL[t].fill }, fill]} />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  track: { width: "100%", overflow: "hidden" },
  fill: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
});
