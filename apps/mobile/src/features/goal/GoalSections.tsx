import { useEffect, useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";

import { goalCopy } from "@/content/goal";
import { grid, layout, tone } from "@/theme/r5";
import { Card, StatTile } from "@/ui/kit";
import { DUR, EASE } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";
import { InfoButton } from "@/ui/visual/InfoButton";

import { GoalChart } from "./chart/GoalChart";
import type { StatTileV3 } from "./goal-v3";
import type { GoalView } from "./goal-view";

const c = goalCopy.screen;
const DRAW_MS = 600;
const easeOut = Easing.bezier(...EASE.out);

/** Left-to-right draw: a card-coloured cover slides off once per visit (transform only). */
const DrawCover = () => {
  const reduced = useReducedMotion();
  const [w, setW] = useState(0);
  const x = useSharedValue(0);
  useEffect(() => {
    if (w > 0 && !reduced) x.value = withDelay(DUR.enter, withTiming(w, { duration: DRAW_MS, easing: easeOut }));
  }, [w, reduced, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  if (reduced) return null;
  return (
    <Animated.View
      pointerEvents="none"
      onLayout={(e: LayoutChangeEvent) => setW(Math.round(e.nativeEvent.layout.width))}
      style={[StyleSheet.absoluteFill, styles.cover, style]}
    />
  );
};

type ChartProps = { readonly chart: NonNullable<GoalView["chart"]>; readonly info: string };

/**
 * Weight chart card: the `(i)` has its own row above the chart (it used to sit on the plot),
 * and the line draws once in 600 ms. The cover is the one stacked layer, inside the plot box.
 */
export const GoalChartCard = ({ chart, info }: ChartProps) => (
  <Card>
    <View style={styles.info}>
      <InfoButton text={info} accessibilityLabel={c.chartTitle} />
    </View>
    <View style={styles.plot}>
      <GoalChart data={chart.data} variant="full" etaWeeks={chart.etaWeeks} height={168} accessibilityLabel={chart.a11y} />
      <DrawCover />
    </View>
  </Card>
);

/** Start / Now / To go: three equal tiles, `Now` on the lilac data tone. */
export const GoalStats = ({ tiles }: { readonly tiles: readonly StatTileV3[] }) => (
  <View style={styles.stats}>
    {tiles.map((t) => (
      <StatTile
        key={t.label}
        label={t.label}
        value={t.number}
        unit={t.unit}
        tone={t.lime ? "lilac" : "surface"}
        accessibilityLabel={`${t.label} ${t.number} ${t.unit}`}
      />
    ))}
  </View>
);

const styles = StyleSheet.create({
  info: { minHeight: layout.tapMin, alignItems: "flex-end", justifyContent: "center" },
  plot: { overflow: "hidden" },
  cover: { backgroundColor: tone.card },
  stats: { flexDirection: "row", gap: grid.x2 },
});
