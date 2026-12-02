import { router, useLocalSearchParams } from "expo-router";
import { BarChart3 } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, type ScrollViewInstance, Text, View } from "react-native";

import { FUEL } from "@/content/fuel";
import { AiBadge } from "@/ui/AiBadge";
import { CapsLabel } from "@/ui/CapsLabel";
import { ScreenScroll } from "@/ui/ScreenScroll";
import { color } from "@/theme/tokens";
import { kcalStatus } from "@/lib/accountability";

import { FuelHero } from "./parts/FuelHero";
import { LoggedList } from "./parts/LoggedList";
import { MacroTiles } from "./parts/MacroTiles";
import { WaterRow } from "./parts/WaterRow";
import { useMealEditor } from "./MealEditor";
import { useMealLogDetail } from "./MealLogDetail";
import { mealOf } from "./meal-log-detail-model";
import { MealPlanSection } from "./MealPlanSection";
import { useMealPlanStore } from "./meal-plan-store";
import { selectLoggedKcal, useFuelStore } from "./fuel-store";
import { sx } from "@/theme/sx";

/** Keeps the plan header clear of the status bar after a deep-link scroll. */
const PLAN_SCROLL_INSET = 72;

/** S50 Fuel v3: lime hero, macro tiles, plan photo rail, water row, logged list. */
export const FuelScreen = () => {
  const meals = useFuelStore((s) => s.meals);
  const target = useFuelStore((s) => s.target);
  const proteinTarget = useFuelStore((s) => s.proteinTarget);
  const hydrate = useFuelStore((s) => s.hydrate);
  const tip = useFuelStore((s) => s.tip);
  const clearTip = useFuelStore((s) => s.clearTip);
  const carbsTarget = useFuelStore((s) => s.carbsTarget);
  const carbsLogged = useFuelStore((s) => s.carbsLogged);
  const fatTarget = useFuelStore((s) => s.fatTarget);
  const fatLogged = useFuelStore((s) => s.fatLogged);
  const waterLoggedMl = useFuelStore((s) => s.waterLoggedMl);
  const waterTargetMl = useFuelStore((s) => s.waterTargetMl);
  const addWater = useFuelStore((s) => s.addWater);

  const hydratePlan = useMealPlanStore((s) => s.hydrate);
  const ensureAfterOnboarding = useMealPlanStore((s) => s.ensureAfterOnboarding);
  const { section } = useLocalSearchParams<{ section?: string }>();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const planY = useRef<number | null>(null);

  const [refreshing, setRefreshing] = useState(false);
  const mealEditor = useMealEditor();
  const mealDetail = useMealLogDetail();

  const scrollToPlan = useCallback(() => {
    if (section !== "plan" || planY.current === null) return;
    scrollRef.current?.scrollTo({ y: Math.max(0, planY.current - PLAN_SCROLL_INSET), animated: true });
  }, [section]);

  useEffect(() => {
    void hydrate();
    void hydratePlan().then(() => ensureAfterOnboarding());
  }, [hydrate, hydratePlan, ensureAfterOnboarding]);

  useEffect(scrollToPlan, [scrollToPlan]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([hydrate(), hydratePlan()]);
    } finally {
      setRefreshing(false);
    }
  }, [hydrate, hydratePlan]);

  const logged = selectLoggedKcal(meals);
  const kcal = kcalStatus(logged, target || 0);
  const protein = meals.reduce((s, meal) => s + meal.proteinG, 0);
  const handleSnap = () => router.push("/(tabs)/meal-snap?mode=camera");

  return (
    <ScreenScroll scrollRef={scrollRef} refreshing={refreshing} onRefresh={handleRefresh}>
      <View style={sx("mb-space-md flex-row items-center justify-between")}>
        <Text style={sx("font-headline text-headline-lg text-on-surface")}>{FUEL.title}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open nutrition history"
          onPress={() => router.push("/(tabs)/history")}
          style={sx("h-11 w-11 items-center justify-center rounded-full bg-surface-container-high")}
        >
          <BarChart3 size={20} color={color.onSurface} />
        </Pressable>
      </View>

      {tip ? (
        <Pressable
          accessibilityRole="button"
          onPress={clearTip}
          style={sx("mb-space-sm max-w-full flex-row items-center gap-1.5 self-start rounded-full bg-primary-fixed/20 px-3 py-1")}
        >
          <AiBadge label={false} tone="lime" size={16} />
          <CapsLabel tone={kcal.over ? "alert" : "lime"}>{tip}</CapsLabel>
        </Pressable>
      ) : null}

      <FuelHero left={kcal.left} over={kcal.over} overBy={kcal.overBy} target={target || 0} pct={kcal.pct} />

      <MacroTiles
        protein={{ logged: protein, target: proteinTarget }}
        carbs={{ logged: carbsLogged, target: carbsTarget }}
        fat={{ logged: fatLogged, target: fatTarget }}
      />

      <View
        onLayout={(e) => {
          planY.current = e.nativeEvent.layout.y;
          scrollToPlan();
        }}
      >
        <MealPlanSection />
      </View>

      <WaterRow loggedMl={waterLoggedMl} targetMl={waterTargetMl} onAdd={(ml) => void addWater(ml)} />

      <LoggedList
        meals={meals}
        onOpen={(meal) => mealDetail.open(mealOf(meal))}
        onActions={mealEditor.openActions}
        onSnap={handleSnap}
      />

      {mealEditor.sheet}
      {mealDetail.sheet}
    </ScreenScroll>
  );
};
