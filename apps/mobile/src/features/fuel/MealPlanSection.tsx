import { useCallback, useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";

import { getMyFoodPrefs } from "@/lib/api";
import { sx } from "@/theme/sx";
import { space } from "@/theme/tokens";
import { AiBadge } from "@/ui/AiBadge";
import { CapsLabel } from "@/ui/CapsLabel";
import { FormSheet, type FormChoice, type FormField } from "@/ui/FormSheet";
import { entrance } from "@/ui/motion/entrance";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";
import { PressCard } from "@/ui/visual/PressCard";
import Animated from "react-native-reanimated";

import { FUEL } from "@/content/fuel";

import type { MealSlot, PlannedMeal } from "@/lib/api";

import { needsDietPrompt } from "./diet-prefs";
import { slotKey } from "./fuel-helpers";
import { canGenerateMealPlanSync } from "./meal-plan-gate";
import { SLOT_LABELS, toAmount } from "./MealEditor";
import { DietPrefsSheet } from "./DietPrefsSheet";
import { MealDetailSheet } from "./MealDetailSheet";
import { PlanHeader } from "./parts/PlanHeader";
import { PlanRailCard } from "./parts/PlanRailCard";
import { planCount } from "./parts/fuel-model";
import { isPlannedOpen, useMealPlanStore } from "./meal-plan-store";

const ADD_FIELDS: readonly FormField[] = [
  { key: "name", label: "Name", placeholder: "e.g. Greek yogurt bowl" },
  { key: "kcal", label: "Calories (kcal)", numeric: true },
  { key: "protein", label: "Protein (g)", numeric: true },
];
const ADD_CHOICE: FormChoice = { key: "slot", label: "Meal", options: SLOT_LABELS };
const ADD_INITIAL = { name: "", kcal: "", protein: "", slot: "Snack" } as const;

/** Fuel "Today's plan" — photo rail (S50). Tap = log, long-press = menu. */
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

  const reduced = useReducedMotion();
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
    else void generate();
  };

  const handlePrefsSaved = () => {
    setSheetOpen(false);
    setNeedsPrefs(false);
    if (!canGenerateMealPlanSync()) return;
    // Existing plan was built with old prefs → rebuild; otherwise first generate.
    void generate(Boolean(plan));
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

  return (
    <View style={sx("mb-space-md")}>
      <PlanHeader
        count={planCount(plan?.meals)}
        canRebalance={Boolean(plan && hasOpen)}
        generating={generating}
        onPrefs={() => setSheetOpen(true)}
        onAdd={() => setAddOpen(true)}
        onRebalance={() => void rebalance("manual")}
      />

      {error ? (
        <View style={sx("mb-space-sm")}>
          <CapsLabel tone="alert">{error}</CapsLabel>
        </View>
      ) : null}

      {plan ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.rail}
          style={styles.railBleed}
        >
          {plan.meals.map((meal, i) => (
            <Animated.View key={meal.id} entering={entrance(i, reduced)}>
              <PlanRailCard
                meal={meal}
                busy={busyId !== null}
                onLog={(m) => void log(m)}
                onOpen={(m) => setDetail({ meal: m, chat: false })}
                onMenu={openMenu}
              />
            </Animated.View>
          ))}
        </ScrollView>
      ) : (
        <PressCard
          accessibilityLabel={FUEL.planMeals}
          onPress={handleGenerate}
          style={sx("flex-row items-center justify-center gap-space-sm rounded-lg bg-primary-fixed p-space-md")}
        >
          <AiBadge label={false} tone="dark" size={18} />
          <Text style={sx("font-headline-semi text-body-lg text-on-primary-fixed")}>
            {generating ? FUEL.building : FUEL.planMeals}
          </Text>
        </PressCard>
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
      <MealDetailSheet
        meal={detail?.meal ?? null}
        startInChat={detail?.chat ?? false}
        onClose={() => setDetail(null)}
      />
      <DietPrefsSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onSaved={handlePrefsSaved}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  rail: { gap: 12, paddingHorizontal: space.margin, paddingBottom: space.xs },
  railBleed: { marginHorizontal: -space.margin },
});
