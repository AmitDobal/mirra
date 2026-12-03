import { useEffect, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Polyline } from "react-native-svg";

import { DUR, EASE } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

import { trendPoints } from "./progress-model";

const AnimatedPolyline = Animated.createAnimatedComponent(Polyline);
const easeOut = Easing.bezier(...EASE.out);
/** Longer than any line this box can hold, so the dash hides the whole stroke at offset = DASH. */
const DASH = 2000;

type Props = {
  /** Oldest → newest; fewer than two points draws nothing. */
  readonly values: readonly number[];
  readonly stroke: string;
  readonly height?: number;
  readonly accessibilityLabel?: string;
};

/**
 * Weight trend line (spec r5-revamp §7.3 Progress): draws left to right in 420 ms, and
 * redraws when a new weigh-in lands. Reduced motion shows the finished line.
 */
export const TrendLine = ({ values, stroke, height = 40, accessibilityLabel }: Props) => {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const p = useSharedValue(reduced ? 1 : 0);
  const key = values.join(",");

  useEffect(() => {
    if (reduced) {
      p.value = 1;
      return;
    }
    p.value = 0;
    p.value = withTiming(1, { duration: DUR.settle, easing: easeOut });
  }, [key, reduced, p]);

  const props = useAnimatedProps(() => ({ strokeDashoffset: DASH * (1 - p.value) }));
  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));
  const points = trendPoints(values, width, height);

  return (
    <View
      onLayout={onLayout}
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? "image" : undefined}
      accessibilityLabel={accessibilityLabel}
      style={{ height }}
    >
      {points ? (
        <Svg width={width} height={height}>
          <AnimatedPolyline
            points={points}
            fill="none"
            stroke={stroke}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={DASH}
            animatedProps={props}
          />
        </Svg>
      ) : null}
    </View>
  );
};
