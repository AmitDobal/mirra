import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Text } from "react-native";

import { useFuelStore } from "@/features/fuel/fuel-store";
import { useMealLogDetail } from "@/features/fuel/MealLogDetail";
import { sx } from "@/theme/sx";
import { ScreenScroll } from "@/ui/ScreenScroll";

import { CalorieChart } from "./CalorieChart";
import { canShiftForward, historyWindow, todayIso, windowLabel } from "./history-model";
import { useHistoryStore } from "./history-store";
import { KpiRow } from "./KpiRow";
import { MacroAdherence } from "./MacroAdherence";
import { HistoryTopBar, RangeSegmented, WindowNav } from "./RangeControls";
import { RecentMeals } from "./RecentMeals";

const handleBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/fuel");
};

const handleSnap = () => router.push("/(tabs)/meal-snap?mode=camera");

/** S54 Nutrition history v3: chart-first Day/Week/Month kcal, KPI tiles, macros, meal rail (AMI-205). */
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

  return (
    <ScreenScroll refreshing={refreshing} onRefresh={handleRefresh}>
      <HistoryTopBar onBack={handleBack} onToday={() => void jumpToToday()} />
      <RangeSegmented value={range} onChange={(r) => void setRange(r)} />
      <WindowNav
        label={windowLabel(range, window)}
        canGoForward={canShiftForward(range, anchor, today)}
        offline={source === "cache"}
        onPrev={() => void shift(-1)}
        onNext={() => void shift(1)}
      />

      {error ? (
        <Text accessibilityRole="alert" style={sx("mb-3 font-body-medium text-body-md text-error")}>
          {error}
        </Text>
      ) : null}

      <CalorieChart days={days} range={range} kpis={kpis} hasData={hasData} loading={loading} />
      <KpiRow days={days} kpis={kpis} proteinAvg={macros.proteinG} today={today} loading={loading && !hasData} />
      <MacroAdherence
        averages={macros}
        proteinTarget={proteinTarget}
        carbsTarget={carbsTarget}
        fatTarget={fatTarget}
      />
      <RecentMeals
        meals={meals}
        expanded={mealsExpanded}
        hasMore={mealsCursor !== null}
        onSeeAll={() => void expandMeals()}
        onPressMeal={mealDetail.open}
        onSnap={handleSnap}
      />
      {mealDetail.sheet}
    </ScreenScroll>
  );
};
