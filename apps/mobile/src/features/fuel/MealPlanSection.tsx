import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";

import { FUEL } from "@/content/fuel";
import { getMyFoodPrefs } from "@/lib/api";
import type { MealSlot, PlannedMeal } from "@/lib/api";
import { openProUpsell } from "@/features/you/AiLimitSheet";
import { isProNow, useIsPro } from "@/stores/pro-access";
import { grid, layout } from "@/theme/r5";
import { FormSheet, type FormChoice, type FormField } from "@/ui/FormSheet";
import { Button, Card, Enter, Txt } from "@/ui/kit";

import { needsDietPrompt } from "./diet-prefs";
import { DietPrefsSheet } from "./DietPrefsSheet";
import { slotKey } from "./fuel-helpers";
import { MealDetailSheet } from "./MealDetailSheet";
import { SLOT_LABELS, toAmount } from "./MealEditor";
import { canGenerateMealPlanSync } from "./meal-plan-gate";
import { mealPlanBuildIntent } from "./meal-plan-intent";
import { isPlannedOpen, useMealPlanStore } from "./meal-plan-store";
import { planCount, railCardWidth } from "./parts/fuel-model";
import { PlanHeader } from "./parts/PlanHeader";
import { PlanRailCard } from "./parts/PlanRailCard";

const ADD_FIELDS: readonly FormField[] = [
  { key: "name", label: "Name", placeholder: "e.g. Greek yogurt bowl" },
  { key: "kcal", label: "Calories (kcal)", numeric: true },
  { key: "protein", label: "Protein (g)", numeric: true },
];
const ADD_CHOICE: FormChoice = { key: "slot", label: "Meal", options: SLOT_LABELS };
const ADD_INITIAL = { name: "", kcal: "", protein: "", slot: "Snack" } as const;

/**
 * Fuel "Today's plan": a rail of planned meals. The plan that appears on its own is the
 * no-AI one (AMI-224). AI runs only from a tap (rebalance, rebuild after new food prefs,
 * Pro's `Plan my meals`) and the server refuses it for free accounts (Pro sheet).
 */
export const MealPlanSection = () => {
  const plan = useMealPlanStore((s) => s.plan);
  const generating = useMealPlanStore((s) => s.generating);
  const busyId = useMealPlanStore((s) => s.busyId);
  const error = useMealPlanStore((s) => s.error);
  const generate = useMealPlanStore((s) => s.generate);
  const log = useMealPlanStore((s) => s.log);
  const swap = useMealPlanStore((s) => s.swap);
  const rebalance = useMealPlanStore((s) => s.rebalance);
  const addItem = useMealPlanStore((s) => s.addItem);
  const deleteItem = useMealPlanStore((s) => s.deleteItem);

  const isPro = useIsPro();
  const { width } = useWindowDimensions();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [needsPrefs, setNeedsPrefs] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [detail, setDetail] = useState<{ meal: PlannedMeal; chat: boolean } | null>(null);

  const refreshNeedsPrefs = useCallback(async () => {
    try {
      setNeedsPrefs(needsDietPrompt(await getMyFoodPrefs()));
    } catch {
      setNeedsPrefs(false); // offline: don't block generating
    }
  }, []);

  useEffect(() => {
    void refreshNeedsPrefs();
  }, [refreshNeedsPrefs]);

  const handleGenerate = () => {
    if (!canGenerateMealPlanSync()) {
      Alert.alert(FUEL.signInTitle, FUEL.signInBody);
      return;
    }
    if (needsPrefs) setSheetOpen(true);
    // Free accounts get the no-AI plan from this tap instead of a paywall and an empty rail.
    else void generate(false, { ai: isProNow() });
  };

  /**
   * `Build with Volt`: the explicit AI tap (r6-discoverability §4). A free account gets the Pro
   * sheet from the client check, with no request. With a plan on screen it is a rebuild.
   */
  const handleBuild = () => {
    if (!isProNow()) {
      openProUpsell();
      return;
    }
    if (!canGenerateMealPlanSync()) {
      Alert.alert(FUEL.signInTitle, FUEL.signInBody);
      return;
    }
    if (needsPrefs) setSheetOpen(true);
    else void generate(Boolean(plan), { ai: true });
  };

  // Chat chip `Make a meal plan`: that tap asked for the build; take the request once.
  const buildRef = useRef(handleBuild);
  buildRef.current = handleBuild;
  useFocusEffect(
    useCallback(() => {
      if (mealPlanBuildIntent.take()) buildRef.current();
    }, []),
  );

  const handlePrefsSaved = () => {
    setSheetOpen(false);
    setNeedsPrefs(false);
    if (!canGenerateMealPlanSync()) return;
    // Existing plan was built with old prefs → rebuild (AI for Pro, no-AI for free); otherwise the first plan.
    void generate(Boolean(plan), { ai: isProNow() });
  };

  const handleAddSubmit = (values: Record<string, string>) => {
    const name = (values.name ?? "").trim();
    if (!name) return;
    void addItem({
      name,
      slot: slotKey(values.slot ?? "snack") as MealSlot,
      kcal: Math.round(toAmount(values.kcal)),
      proteinG: Math.round(toAmount(values.protein)),
    });
  };

  const handleDelete = (meal: PlannedMeal) =>
    Alert.alert("Remove from plan?", meal.title, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => void deleteItem(meal) },
    ]);

  const hasOpen = Boolean(plan?.meals.some(isPlannedOpen));

  const openMenu = (meal: PlannedMeal) =>
    Alert.alert(meal.title, undefined, [
      ...(isPlannedOpen(meal) ? [{ text: "Log", onPress: () => void log(meal) }] : []),
      { text: "Details", onPress: () => setDetail({ meal, chat: false }) },
      ...(isPlannedOpen(meal)
        ? [
            { text: "Chef", onPress: () => setDetail({ meal, chat: true }) },
            { text: "Swap", onPress: () => void swap(meal) },
            { text: "Delete", style: "destructive" as const, onPress: () => handleDelete(meal) },
          ]
        : []),
      { text: "Cancel", style: "cancel" as const },
    ]);

  const cardWidth = railCardWidth(width);

  return (
    <View style={styles.group}>
      <PlanHeader
        count={planCount(plan?.meals)}
        canRebalance={Boolean(plan && hasOpen)}
        generating={generating}
        isPro={isPro}
        onBuild={handleBuild}
        onPrefs={() => setSheetOpen(true)}
        onAdd={() => setAddOpen(true)}
        onRebalance={() => void rebalance("manual")}
      />

      {error ? (
        <Txt role="bodySm" ink="danger">
          {error}
        </Txt>
      ) : null}

      {plan && plan.meals.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail} style={styles.railBleed}>
          {plan.meals.map((meal, i) => (
            <Enter key={meal.id} index={i}>
              <PlanRailCard
                meal={meal}
                width={cardWidth}
                busy={busyId !== null}
                onLog={(m) => void log(m)}
                onOpen={(m) => setDetail({ meal: m, chat: false })}
                onMenu={openMenu}
              />
            </Enter>
          ))}
        </ScrollView>
      ) : (
        <Card>
          <View style={styles.empty}>
            <Txt role="subhead" header>
              No plan for today
            </Txt>
            <Button
              variant="secondary"
              size="md"
              label={plan ? "Add a meal" : FUEL.planMeals}
              loading={generating}
              onPress={plan ? () => setAddOpen(true) : handleGenerate}
            />
          </View>
        </Card>
      )}

      <FormSheet
        visible={addOpen}
        title="Add to plan"
        submitLabel="Add"
        fields={ADD_FIELDS}
        choice={ADD_CHOICE}
        initial={ADD_INITIAL}
        onClose={() => setAddOpen(false)}
        onSubmit={handleAddSubmit}
      />
      <MealDetailSheet meal={detail?.meal ?? null} startInChat={detail?.chat ?? false} onClose={() => setDetail(null)} />
      <DietPrefsSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} onSaved={handlePrefsSaved} />
    </View>
  );
};

const styles = StyleSheet.create({
  group: { gap: layout.gutter },
  rail: { gap: layout.gutter, paddingHorizontal: layout.margin },
  railBleed: { marginHorizontal: -layout.margin },
  empty: { gap: grid.x3 },
});
