import { useEffect } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

import { color } from "@/theme/tokens";
import { sx } from "@/theme/sx";
import { useCheckPop, useReducedMotion } from "@/ui/motion";

import { formatClock } from "./HudParts";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
/** s63: `w-44` ring (176 pt), 9 / 160 stroke. */
export const RING_PT = 176;
const STROKE = 10;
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

/** s63 centrepiece: lime ring that drains linearly while resting; `REST` flips to `GO` at zero. */
export const RestRing = ({ left, pct, word, resting, onSkip, size = RING_PT }: Props) => {
  const r = (size - STROKE) / 2;
  const c = 2 * Math.PI * r;
  const reduced = useReducedMotion();
  const go = word === "GO";
  const t = useSharedValue(pct);
  // GO: one check pop on the word + success haptic (rest is over).
  const pop = useCheckPop(go);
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
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color.surfaceContainerHigh} strokeWidth={STROKE} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color.primaryFixed}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={c}
          animatedProps={props}
          fill="none"
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <Text style={[sx("font-display text-display-metric text-on-surface"), styles.tabular]}>{formatClock(left)}</Text>
      <Animated.View style={go ? pop : undefined}>
        <Text
          style={sx(`mt-1 font-label-bold text-label-caps ${go ? "text-primary-fixed" : "text-on-surface-variant"}`)}
        >
          {word}
        </Text>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  box: { alignItems: "center", justifyContent: "center" },
  svg: { position: "absolute" },
  tabular: { fontVariant: ["tabular-nums"] },
});
