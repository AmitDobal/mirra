import { useEffect, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedProps, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

import { tone } from "@/theme/r5";
import { DUR, EASE, fillFraction } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const easeOut = Easing.bezier(...EASE.out);

type RingTone = "lime" | "lilac" | "ink";

const STROKE: Record<RingTone, { readonly fill: string; readonly track: string }> = {
  lime: { fill: tone.accent, track: tone.field },
  lilac: { fill: tone.accent2, track: tone.field },
  ink: { fill: tone.onAccent, track: tone.hairlineInk },
};

type Props = {
  readonly value: number;
  readonly target: number;
  readonly size?: number;
  readonly stroke?: number;
  readonly tone?: RingTone;
  /** Wait for the section entrance before filling. */
  readonly delayMs?: number;
  /** Centred inside the ring (a number, an icon). */
  readonly children?: ReactNode;
  readonly accessibilityLabel?: string;
};

/**
 * Progress ring (spec r5-revamp §7 "F" on a circle). Fills once from 0, retargets when the
 * value changes, clamps at a full ring. Reduced motion draws the end state.
 */
export const Ring = ({
  value,
  target,
  size = 72,
  stroke = 8,
  tone: t = "lime",
  delayMs = 0,
  children,
  accessibilityLabel,
}: Props) => {
  const reduced = useReducedMotion();
  const fraction = fillFraction(value, target);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = useSharedValue(reduced ? fraction : 0);

  useEffect(() => {
    p.value = reduced ? fraction : withDelay(delayMs, withTiming(fraction, { duration: DUR.settle, easing: easeOut }));
  }, [fraction, reduced, delayMs, p]);

  const props = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - p.value) }));
  const mid = size / 2;
  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? "progressbar" : undefined}
      accessibilityLabel={accessibilityLabel}
      style={[styles.box, { width: size, height: size }]}
    >
      <Svg width={size} height={size} style={styles.svg}>
        <Circle cx={mid} cy={mid} r={r} stroke={STROKE[t].track} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={mid}
          cy={mid}
          r={r}
          stroke={STROKE[t].fill}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          animatedProps={props}
          fill="none"
          rotation={-90}
          origin={`${mid}, ${mid}`}
        />
      </Svg>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { alignItems: "center", justifyContent: "center" },
  // The drawing sits behind the centred child; it is the ring's own layer, not content.
  svg: { position: "absolute" },
});
