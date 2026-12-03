import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { CalendarDays } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { HISTORY } from "@/content/history";
import { useFuelStore } from "@/features/fuel/fuel-store";
import { layout, radii, tone } from "@/theme/r5";
import { Enter, Screen, ScreenHeader } from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";
import { useColdBackFallback } from "@/ui/nav/use-cold-back";

import { CheckInsHistory } from "./CheckInsHistory";
import { canShiftForward, historyWindow, todayIso, windowLabel } from "./history-model";
import { useHistoryStore } from "./history-store";
import { HubChips } from "./HubParts";
import { toAnchor, toHubTab, type HubTab } from "./hub-model";
import { MealsHistory } from "./MealsHistory";
import { RangeSegmented, WindowNav } from "./RangeControls";
import { WeightHistory } from "./WeightHistory";
import { WorkoutsHistory } from "./WorkoutsHistory";

/** Cold link with no back stack: History belongs to Progress (spec r6-discoverability §8). */
const toProgress = () => router.replace("/(tabs)/progress");
const handleBack = () => {
  if (router.canGoBack()) router.back();
  else toProgress();
};

/**
 * History hub (spec r6-discoverability §5): one place to look back. Four filter chips
 * (Workouts · Meals · Weight · Check-ins), then the range chips and the date stepper, which
 * apply to every filter. Opens on Workouts; Fuel's link sends `?tab=meals`; Today's day sheet
 * sends `?anchor=<date>`. The list cross-fades on a filter or range change (160 ms, opacity
 * only, none under reduced motion); rows do not stagger.
 */
export const HistoryScreen = () => {
  const params = useLocalSearchParams<{ tab?: string; anchor?: string }>();
  const [tab, setTab] = useState<HubTab>(() => toHubTab(params.tab));
  const range = useHistoryStore((s) => s.range);
  const anchor = useHistoryStore((s) => s.anchor);
  const source = useHistoryStore((s) => s.source);
  const load = useHistoryStore((s) => s.load);
  const loadMeals = useHistoryStore((s) => s.loadMeals);
  const setRange = useHistoryStore((s) => s.setRange);
  const setAnchor = useHistoryStore((s) => s.setAnchor);
  const shift = useHistoryStore((s) => s.shift);
  const jumpToToday = useHistoryStore((s) => s.jumpToToday);
  const hydrateFuel = useFuelStore((s) => s.hydrate);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const reduced = useReducedMotion();
  useColdBackFallback(toProgress);

  // A new link while the screen is mounted (Fuel → Meals, day sheet → that week).
  useEffect(() => setTab(toHubTab(params.tab)), [params.tab]);
  useEffect(() => {
    if (params.anchor) void setAnchor(toAnchor(params.anchor, todayIso()));
  }, [params.anchor, setAnchor]);

  // Meals keeps its store (1 h cache; logging a meal invalidates it). The other filters fetch
  // only while they are on screen.
  const meals = tab === "meals";
  useFocusEffect(
    useCallback(() => {
      if (!meals) return;
      void load();
      void loadMeals();
      void hydrateFuel();
    }, [meals, load, loadMeals, hydrateFuel]),
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (meals) await Promise.all([load({ force: true }), loadMeals({ force: true }), hydrateFuel()]);
      else setRefreshKey((n) => n + 1);
    } finally {
      setRefreshing(false);
    }
  }, [meals, load, loadMeals, hydrateFuel]);

  const today = todayIso();
  const { from, to } = historyWindow(range, anchor);
  const window = useMemo(() => ({ from, to }), [from, to]);

  return (
    <Screen
      dock
      refreshing={refreshing}
      onRefresh={handleRefresh}
      header={
        <ScreenHeader
          title={HISTORY.title}
          onBack={handleBack}
          trailing={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Jump to today"
              onPress={() => void jumpToToday()}
              style={({ pressed }) => [styles.round, pressed ? styles.pressed : null]}
            >
              <CalendarDays size={20} color={tone.text} />
            </Pressable>
          }
        />
      }
    >
      <View style={styles.sections}>
        <Enter index={0} style={styles.group}>
          <HubChips value={tab} onChange={setTab} />
          <RangeSegmented value={range} onChange={(r) => void setRange(r)} />
          <WindowNav
            label={windowLabel(range, historyWindow(range, anchor))}
            canGoForward={canShiftForward(range, anchor, today)}
            offline={meals && source === "cache"}
            onPrev={() => void shift(-1)}
            onNext={() => void shift(1)}
          />
        </Enter>

        <Animated.View
          key={`${tab}|${from}|${to}|${refreshKey}`}
          entering={reduced ? undefined : FadeIn.duration(DUR.quick)}
          style={styles.sections}
        >
          {tab === "workouts" ? <WorkoutsHistory window={window} active /> : null}
          {tab === "meals" ? <MealsHistory /> : null}
          {tab === "weight" ? <WeightHistory window={window} active /> : null}
          {tab === "checkIns" ? <CheckInsHistory window={window} active /> : null}
        </Animated.View>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  sections: { gap: layout.section },
  group: { gap: layout.gutter },
  round: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  pressed: { opacity: 0.7 },
});
