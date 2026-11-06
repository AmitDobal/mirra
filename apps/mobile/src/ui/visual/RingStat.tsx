import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { MICRO, clampPct } from "@/ui/motion/micro-model";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Props = {
  /** 0..100, clamped. */
  readonly pct: number;
  /** Number shown inside (defaults to the clamped pct). */
  readonly value?: string;
  readonly caption?: string;
  readonly size?: number;
  readonly stroke?: number;
  readonly tone?: "lime" | "lilac";
};

/** SVG ring that fills from 0 on mount (500 ms) with the number inside. */
export const RingStat = ({ pct, value, caption, size = 88, stroke = 8, tone = "lime" }: Props) => {
  const reduced = useReducedMotion();
  const p = clampPct(pct);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const t = useSharedValue(reduced ? p : 0);
  useEffect(() => {
    t.value = reduced ? p : withTiming(p, { duration: MICRO.fillMs, easing: Easing.out(Easing.cubic) });
  }, [p, reduced, t]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - t.value / 100) }));
  const mid = size / 2;
  return (
    <View style={[styles.box, { width: size, height: size }]} accessibilityLabel={`${Math.round(p)}%`}>
      <Svg width={size} height={size} style={styles.svg}>
        <Circle cx={mid} cy={mid} r={r} stroke={color.surfaceContainerHighest} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={mid}
          cy={mid}
          r={r}
          stroke={tone === "lime" ? color.primaryFixed : color.secondary}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          animatedProps={props}
          fill="none"
          rotation={-90}
          origin={`${mid}, ${mid}`}
        />
      </Svg>
      <Text style={sx("font-headline text-headline-sm text-on-surface")}>{value ?? `${Math.round(p)}%`}</Text>
      {caption ? <Text style={sx("font-label-bold text-label-md text-on-surface-variant")}>{caption}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { alignItems: "center", justifyContent: "center" },
  svg: { position: "absolute" },
});
