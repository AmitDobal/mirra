import { router, useFocusEffect, useIsFocused } from "expo-router";
import { CalendarDays } from "lucide-react-native";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { HISTORY } from "@/content/history";
import { useFuelStore } from "@/features/fuel/fuel-store";
import { useMealLogDetail } from "@/features/fuel/MealLogDetail";
import { openLogMeal } from "@/features/fuel/open-scan";
import { layout, radii, tone } from "@/theme/r5";
import { Button, Enter, Screen, ScreenHeader, Txt, Volt } from "@/ui/kit";

import { CalorieChart } from "./CalorieChart";
import { canShiftForward, historyWindow, todayIso, windowLabel } from "./history-model";
import { useHistoryStore } from "./history-store";
import { emptyLine } from "./history-view";
import { KpiRow, MacroAdherence } from "./KpiRow";
import { RangeSegmented, WindowNav } from "./RangeControls";
import { RecentMeals } from "./RecentMeals";

const handleBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/fuel");
};

/**
 * Nutrition history (spec r5-revamp §8): "How did my week go?". Range chips, a date stepper,
 * the average with its bars, two tiles, macros, meals. An empty window is Volt resting with
 * one line and one button, not a card full of `N/A` (audit F-05).
 */
export const HistoryScreen = () => {
  const range = useHistoryStore((s) => s.range);
  const anchor = useHistoryStore((s) => s.anchor);
  const days = useHistoryStore((s) => s.days);
  const kpis = useHistoryStore((s) => s.kpis);
  const macros = useHistoryStore((s) => s.macros);
  const hasData = useHistoryStore((s) => s.hasData);
  const source = useHistoryStore((s) => s.source);
  const loading = useHistoryStore((s) => s.loading);
  const error = useHistoryStore((s) => s.error);
  const meals = useHistoryStore((s) => s.meals);
  const mealsCursor = useHistoryStore((s) => s.mealsCursor);
  const mealsExpanded = useHistoryStore((s) => s.mealsExpanded);
  const load = useHistoryStore((s) => s.load);
  const loadMeals = useHistoryStore((s) => s.loadMeals);
  const expandMeals = useHistoryStore((s) => s.expandMeals);
  const setRange = useHistoryStore((s) => s.setRange);
  const shift = useHistoryStore((s) => s.shift);
  const jumpToToday = useHistoryStore((s) => s.jumpToToday);
  const proteinTarget = useFuelStore((s) => s.proteinTarget);
  const carbsTarget = useFuelStore((s) => s.carbsTarget);
  const fatTarget = useFuelStore((s) => s.fatTarget);
  const hydrateFuel = useFuelStore((s) => s.hydrate);
  const [refreshing, setRefreshing] = useState(false);
  const mealDetail = useMealLogDetail();
  const focused = useIsFocused();

  // Mount + refocus: the store skips the network while the 1h cache is fresh
  // (logging or editing a meal calls `invalidate()`, so the next focus refetches).
  useFocusEffect(
    useCallback(() => {
      void load();
      void loadMeals();
      void hydrateFuel();
    }, [load, loadMeals, hydrateFuel]),
  );

  // Pull-to-refresh always bypasses the TTL.
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([load({ force: true }), loadMeals({ force: true }), hydrateFuel()]);
    } finally {
      setRefreshing(false);
    }
  }, [load, loadMeals, hydrateFuel]);

  const today = todayIso();
  const window = historyWindow(range, anchor);
  const empty = !hasData && !loading;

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
          <RangeSegmented value={range} onChange={(r) => void setRange(r)} />
          <WindowNav
            label={windowLabel(range, window)}
            canGoForward={canShiftForward(range, anchor, today)}
            offline={source === "cache"}
            onPrev={() => void shift(-1)}
            onNext={() => void shift(1)}
          />
        </Enter>

        {error ? (
          <View accessible accessibilityRole="alert">
            <Txt role="bodySm" ink="danger">
              {error}
            </Txt>
          </View>
        ) : null}

        {empty ? (
          <View style={styles.empty}>
            <Volt pose="rest" size={160} paused={!focused} />
            <Txt role="heading" header center>
              {emptyLine(range)}
            </Txt>
            <Button label="Log a meal" onPress={openLogMeal} />
          </View>
        ) : (
          <>
            <Enter index={1}>
              <CalorieChart days={days} range={range} kpis={kpis} hasData={hasData} />
            </Enter>
            <Enter index={2}>
              <KpiRow kpis={kpis} proteinAvg={macros.proteinG} />
            </Enter>
            <Enter index={3}>
              <MacroAdherence averages={macros} proteinTarget={proteinTarget} carbsTarget={carbsTarget} fatTarget={fatTarget} />
            </Enter>
          </>
        )}

        {empty && meals.length === 0 ? null : (
          <Enter index={4}>
            <RecentMeals
              meals={meals}
              expanded={mealsExpanded}
              hasMore={mealsCursor !== null}
              onSeeAll={() => void expandMeals()}
              onPressMeal={mealDetail.open}
              onLog={openLogMeal}
            />
          </Enter>
        )}
      </View>
      {mealDetail.sheet}
    </Screen>
  );
};

const styles = StyleSheet.create({
  sections: { gap: layout.section },
  group: { gap: layout.gutter },
  empty: { alignItems: "center", gap: layout.gutter, paddingVertical: layout.section },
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
