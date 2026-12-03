import { router, useLocalSearchParams } from "expo-router";
import { BarChart3, X } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View, type ScrollViewInstance } from "react-native";

import { FUEL } from "@/content/fuel";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Enter, Screen, ScreenHeader, Txt } from "@/ui/kit";

import { selectLoggedKcal, useFuelStore } from "./fuel-store";
import { useMealEditor } from "./MealEditor";
import { useMealLogDetail } from "./MealLogDetail";
import { mealOf } from "./meal-log-detail-model";
import { MealPlanSection } from "./MealPlanSection";
import { useMealPlanStore } from "./meal-plan-store";
import { openLogMeal, openMealScan } from "./open-scan";
import { FuelHero } from "./parts/FuelHero";
import { heroView } from "./parts/fuel-model";
import { LoggedList } from "./parts/LoggedList";
import { MacroTiles } from "./parts/MacroTiles";
import { WaterRow } from "./parts/WaterRow";

/** Keeps the plan header clear of the top edge after a deep-link scroll. */
const PLAN_SCROLL_INSET = 12;

/**
 * Fuel (spec r5-revamp §8): "How much can I still eat?". Lime hero with the number left and
 * the two ways to log, three macro rings, today's plan, water, logged meals. Sections rise
 * in once on mount; a saved meal makes the hero count from the old number.
 */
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
    // Mount path: the no-AI plan only (AMI-224). AI plans come from a tap in the plan section.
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

  const hero = heroView(selectLoggedKcal(meals), target);
  const protein = meals.reduce((s, meal) => s + meal.proteinG, 0);
  const handleSnap = () => openMealScan("camera");

  return (
    <Screen
      dock
      scrollRef={scrollRef}
      refreshing={refreshing}
      onRefresh={handleRefresh}
      header={
        <ScreenHeader
          variant="root"
          title={FUEL.title}
          trailing={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open nutrition history"
              onPress={() => router.push({ pathname: "/(tabs)/history", params: { tab: "meals" } })}
              style={({ pressed }) => [styles.round, pressed ? styles.pressed : null]}
            >
              <BarChart3 size={20} color={tone.text} />
            </Pressable>
          }
        />
      }
    >
      <View style={styles.sections}>
        {tip ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${tip}. Dismiss`}
            onPress={clearTip}
            style={styles.tip}
          >
            <Txt role="bodySm" ink={hero.over ? "danger" : "body"} numberOfLines={2} style={styles.flex}>
              {tip}
            </Txt>
            <X size={16} color={tone.textMuted} />
          </Pressable>
        ) : null}

        <Enter index={0}>
          <FuelHero hero={hero} onSnap={handleSnap} onLog={openLogMeal} />
        </Enter>

        <Enter index={1}>
          <MacroTiles
            protein={{ logged: protein, target: proteinTarget }}
            carbs={{ logged: carbsLogged, target: carbsTarget }}
            fat={{ logged: fatLogged, target: fatTarget }}
          />
        </Enter>

        <View
          onLayout={(e) => {
            planY.current = e.nativeEvent.layout.y;
            scrollToPlan();
          }}
        >
          <Enter index={2}>
            <MealPlanSection />
          </Enter>
        </View>

        <Enter index={3}>
          <WaterRow loggedMl={waterLoggedMl} targetMl={waterTargetMl} onAdd={(ml) => void addWater(ml)} />
        </Enter>

        <Enter index={4}>
          <LoggedList
            meals={meals}
            onOpen={(meal) => mealDetail.open(mealOf(meal))}
            onActions={mealEditor.openActions}
            onSnap={handleSnap}
          />
        </Enter>
      </View>

      {mealEditor.sheet}
      {mealDetail.sheet}
    </Screen>
  );
};

const styles = StyleSheet.create({
  sections: { gap: layout.section },
  flex: { minWidth: 0, flex: 1 },
  round: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  pressed: { opacity: 0.7 },
  tip: {
    minHeight: layout.tapMin,
    flexDirection: "row",
    alignItems: "center",
    gap: grid.x3,
    borderRadius: radii.tile,
    paddingHorizontal: grid.x4,
    paddingVertical: grid.x2,
    backgroundColor: tone.cardRaised,
  },
});
