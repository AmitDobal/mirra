import { router } from "expo-router";
import { ChevronLeft, Ellipsis } from "lucide-react-native";
import { useEffect, useState, type ReactNode } from "react";
import { BackHandler, StyleSheet, Text, View, useWindowDimensions, type LayoutChangeEvent } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { goalCopy } from "@/content/goal";
import { HeroRing } from "@/features/fuel/parts/HeroRing";
import { sx } from "@/theme/sx";
import { color, font, type } from "@/theme/tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";
import { HeroCard } from "@/ui/visual/HeroCard";
import { InfoButton } from "@/ui/visual/InfoButton";
import { PressCard } from "@/ui/visual/PressCard";
import { StatTile } from "@/ui/visual/StatTile";

import { GoalChart } from "./chart/GoalChart";
import type { GoalHeroV3, StatTileV3 } from "./goal-v3";
import type { GoalView } from "./goal-view";

const c = goalCopy.screen;
const DRAW_MS = 600;

/** Back with no history (cold deep link) → You tab, never an app exit. */
const goBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/you");
};

const Round = ({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) => (
  <PressCard accessibilityLabel={label} onPress={onPress} style={sx("h-10 w-10 items-center justify-center rounded-full bg-surface-container-high")}>
    {children}
  </PressCard>
);

/** s57 56pt top bar: round back, `Goal`, round ⋯ (edit + restart). */
export const GoalTopBar = ({ onMore }: { readonly onMore: (() => void) | null }) => {
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (router.canGoBack()) return false;
      router.replace("/(tabs)/you");
      return true;
    });
    return () => sub.remove();
  }, []);
  return (
    <View style={sx("h-14 flex-row items-center justify-between")}>
      <Round label={c.back} onPress={goBack}>
        <ChevronLeft size={22} color={color.onSurface} />
      </Round>
      <Text accessibilityRole="header" style={sx("font-label text-label-lg text-on-surface")}>
        {c.title}
      </Text>
      {onMore ? (
        <Round label={c.more} onPress={onMore}>
          <Ellipsis size={20} color={color.onSurface} />
        </Round>
      ) : (
        <View style={sx("w-10")} />
      )}
    </View>
  );
};

/** s57 lime hero: `75 KG GOAL` chip, date, range, dark status pill, % ring (fills once per visit). */
export const GoalHero = ({ hero, status }: { readonly hero: GoalHeroV3; readonly status: GoalView["status"] }) => {
  const { width } = useWindowDimensions();
  const compact = width < 380;
  return (
    <HeroCard
      compact={compact}
      chip={hero.chip}
      topRight={
        <View style={sx("rounded-full bg-on-primary-fixed px-3 py-1")} accessibilityLabel={status.label}>
          <Text style={sx("font-label-bold text-label-md text-primary-fixed")}>{status.label}</Text>
        </View>
      }
      title={hero.title}
      sub={hero.sub}
      right={hero.pct === null ? undefined : <HeroRing pct={hero.pct} label={`${hero.pct}%`} animate size={compact ? 96 : 120} stroke={11} />}
    />
  );
};

/** Left-to-right reveal: a card-coloured cover slides off once per visit (transform only). */
const DrawCover = () => {
  const reduced = useReducedMotion();
  const [w, setW] = useState(0);
  const x = useSharedValue(0);
  useEffect(() => {
    if (w > 0 && !reduced) x.value = withTiming(w, { duration: DRAW_MS, easing: Easing.out(Easing.cubic) });
  }, [w, reduced, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  if (reduced) return null;
  return (
    <Animated.View
      pointerEvents="none"
      onLayout={(e: LayoutChangeEvent) => setW(Math.round(e.nativeEvent.layout.width))}
      style={[StyleSheet.absoluteFill, sx("bg-surface-container-low"), style]}
    />
  );
};

/** s57 chart card: no title, no legend; `(i)` explains the lines (and holds the calibrating note). */
export const GoalChartCard = ({ chart, info }: { readonly chart: NonNullable<GoalView["chart"]>; readonly info: string }) => (
  <View style={sx("overflow-hidden rounded-md border border-surface-container-high bg-surface-container-low p-space-md")}>
    <View style={[sx("absolute right-3 top-3"), styles.onTop]}>
      <InfoButton text={info} accessibilityLabel={c.chartTitle} />
    </View>
    <View style={sx("overflow-hidden")}>
      <GoalChart data={chart.data} variant="full" etaWeeks={chart.etaWeeks} height={168} accessibilityLabel={chart.a11y} />
      <DrawCover />
    </View>
  </View>
);

/** s57 Start / Now / To go: big number, small unit, Now in lime. */
export const GoalStats = ({ tiles }: { readonly tiles: readonly StatTileV3[] }) => (
  <View style={sx("flex-row gap-[10px]")}>
    {tiles.map((t) => (
      <StatTile
        key={t.label}
        label={t.label}
        unit={t.unit}
        value={
          <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.metric, t.lime && styles.lime]}>
            {t.number}
          </Text>
        }
      />
    ))}
  </View>
);

const styles = StyleSheet.create({
  metric: {
    fontFamily: font.display,
    fontSize: type.displayMetric.size,
    lineHeight: type.displayMetric.line,
    letterSpacing: type.displayMetric.size * type.displayMetric.tracking,
    color: color.onSurface,
  },
  lime: { color: color.primaryFixed },
  onTop: { zIndex: 1 },
});
