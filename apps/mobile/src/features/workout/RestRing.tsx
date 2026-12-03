import { useEffect } from "react";
import { Pressable, StyleSheet } from "react-native";
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

import { tone } from "@/theme/r5";
import { Txt } from "@/ui/kit";
import { useReducedMotion } from "@/ui/motion";

import { formatClock } from "./live-model";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
export const RING_PT = 132;
const STROKE = 8;
/** Matches the 250 ms tick so the drain reads as one linear sweep. */
const DRAIN_MS = 250;

type Props = {
  /** Seconds left. */
  readonly left: number;
  /** 0..100 of the rest prescription left. */
  readonly pct: number;
  readonly word: "REST" | "GO";
  /** Counting down: the ring is a "skip rest" button. */
  readonly resting: boolean;
  readonly onSkip: () => void;
  /** Ring diameter; short screens (iPhone SE) pass a smaller one. */
  readonly size?: number;
};

/**
 * The rest countdown (r5): a lime ring that drains linearly. It is a real timer and is only
 * on screen while a rest is running (audit W-01); tap it to skip the rest.
 */
export const RestRing = ({ left, pct, word, resting, onSkip, size = RING_PT }: Props) => {
  const r = (size - STROKE) / 2;
  const c = 2 * Math.PI * r;
  const reduced = useReducedMotion();
  const t = useSharedValue(pct);
  useEffect(() => {
    // A refill (new rest) jumps; only the drain animates.
    t.value = reduced || pct > t.value ? pct : withTiming(pct, { duration: DRAIN_MS, easing: Easing.linear });
  }, [pct, reduced, t]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - t.value / 100) }));
  return (
    <Pressable
      accessibilityRole={resting ? "button" : "text"}
      accessibilityLabel={resting ? `Rest ${formatClock(left)}, skip rest` : `${word} ${formatClock(left)}`}
      accessibilityHint={resting ? "Ends the rest now" : undefined}
      disabled={!resting}
      onPress={onSkip}
      style={[styles.box, { width: size, height: size }]}
    >
      <Svg width={size} height={size} style={styles.svg}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={tone.field} strokeWidth={STROKE} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={tone.accent}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={c}
          animatedProps={props}
          fill="none"
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <Txt role="metric" ink="strong" style={styles.tabular}>
        {formatClock(left)}
      </Txt>
      <Txt role="label" ink="muted">
        {word}
      </Txt>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  box: { alignItems: "center", justifyContent: "center" },
  svg: { position: "absolute" },
  tabular: { fontVariant: ["tabular-nums"] },
});
