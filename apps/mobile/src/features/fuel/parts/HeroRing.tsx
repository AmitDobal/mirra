import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { MICRO, clampPct } from "@/ui/motion/micro-model";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const TRACK_OPACITY = 0.15;

type Props = {
  /** Ring fill 0..100. */
  readonly pct: number;
  readonly label: string;
  /** Fill from 0 (first mount of the day); false = start at the value. */
  readonly animate: boolean;
  readonly size?: number;
  readonly stroke?: number;
};

/**
 * S50 hero ring: dark ring on the lime card (on-primary-fixed stroke, 15% track per Stitch). `RingStat` is drawn
 * for dark surfaces (lime stroke, light text), so the hero gets this lime-card variant.
 */
export const HeroRing = ({ pct, label, animate, size = 112, stroke = 10 }: Props) => {
  const reduced = useReducedMotion();
  const p = clampPct(pct);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const t = useSharedValue(reduced || !animate ? p : 0);
  useEffect(() => {
    t.value = reduced ? p : withTiming(p, { duration: MICRO.fillMs, easing: Easing.out(Easing.cubic) });
  }, [p, reduced, t]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - t.value / 100) }));
  const mid = size / 2;
  return (
    <View style={[styles.box, { width: size, height: size }]} accessibilityLabel={label}>
      <Svg width={size} height={size} style={styles.svg}>
        <Circle
          cx={mid}
          cy={mid}
          r={r}
          stroke={color.onPrimaryFixed}
          strokeOpacity={TRACK_OPACITY}
          strokeWidth={stroke}
          fill="none"
        />
        <AnimatedCircle
          cx={mid}
          cy={mid}
          r={r}
          stroke={color.onPrimaryFixed}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          animatedProps={props}
          fill="none"
          rotation={-90}
          origin={`${mid}, ${mid}`}
        />
      </Svg>
      <Text style={sx("font-headline text-headline-sm text-on-primary-fixed")}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  box: { alignItems: "center", justifyContent: "center" },
  svg: { position: "absolute" },
});
