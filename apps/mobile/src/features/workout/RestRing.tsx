import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

import { color } from "@/theme/tokens";
import { sx } from "@/theme/sx";
import { useReducedMotion } from "@/ui/motion";

import { formatClock } from "./HudParts";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const SIZE = 160;
const STROKE = 10;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;

type Props = {
  /** Seconds left. */
  readonly left: number;
  /** 0..100 of the rest prescription left. */
  readonly pct: number;
  readonly word: "REST" | "GO";
};

/** s63 centrepiece: lime ring that drains linearly while resting; `REST` flips to `GO` at zero. */
export const RestRing = ({ left, pct, word }: Props) => {
  const reduced = useReducedMotion();
  const t = useSharedValue(pct);
  useEffect(() => {
    t.value = reduced ? pct : withTiming(pct, { duration: 250, easing: Easing.linear });
  }, [pct, reduced, t]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: C * (1 - t.value / 100) }));
  const go = word === "GO";
  return (
    <View style={styles.box} accessibilityLabel={`${word} ${formatClock(left)}`}>
      <Svg width={SIZE} height={SIZE} style={styles.svg}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={color.surfaceContainerHigh} strokeWidth={STROKE} fill="none" />
        <AnimatedCircle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          stroke={color.primaryFixed}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={C}
          animatedProps={props}
          fill="none"
          rotation={-90}
          origin={`${SIZE / 2}, ${SIZE / 2}`}
        />
      </Svg>
      <Text style={sx("font-display text-display-metric text-on-surface")}>{formatClock(left)}</Text>
      <Text style={sx(`font-label-bold text-label-lg ${go ? "text-primary-fixed" : "text-on-surface-variant"}`)}>
        {word}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" },
  svg: { position: "absolute" },
});
