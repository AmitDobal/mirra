import { router } from "expo-router";
import { Camera, Check, Images, Mic, X } from "lucide-react-native";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LOG_MEAL } from "@/content/fuel";
import { errorMessage, logger } from "@/lib/logger";
import { sx } from "@/theme/sx";
import { color, space } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { useCheckPop } from "@/ui/motion/micro";
import { ScreenScroll } from "@/ui/ScreenScroll";
import { PressCard } from "@/ui/visual/PressCard";

import { useFuelStore } from "./fuel-store";
import { KcalStepper } from "./parts/KcalStepper";
import {
  isEmptyMeal,
  KCAL_MAX,
  KCAL_STEP,
  mealName,
  mealTotals,
  PROTEIN_MAX,
  PROTEIN_STEP,
  savedLine,
  slotForHour,
  toggleAdd,
} from "./parts/log-meal-model";
import { QuickAddChips } from "./parts/QuickAddChips";
import { SlotChips, type MealSlotLabel } from "./parts/SlotChips";
import { promptRebalanceIfOffPlan } from "./rebalance-prompt";

/** Time the check pop + macro line stay up before closing. */
const SAVED_HOLD_MS = 700;

const TILES = [
  { mode: "camera", label: LOG_MEAL.snap, Icon: Camera, lime: true },
  { mode: "gallery", label: LOG_MEAL.photo, Icon: Images, lime: false },
  { mode: "describe", label: LOG_MEAL.describe, Icon: Mic, lime: false },
] as const;

/** Back to Fuel; deep links with no history land on the Fuel tab. */
const close = () => (router.canGoBack() ? router.back() : router.replace("/(tabs)/fuel"));

/** S51 Log meal v3: slot pills, Snap / Photo / Describe tiles, or type it, steppers, quick adds. */
export const LogMealScreen = () => {
  const insets = useSafeAreaInsets();
  const [slot, setSlot] = useState<MealSlotLabel>(() => slotForHour(new Date().getHours()));
  const [name, setName] = useState("");
  const [baseKcal, setBaseKcal] = useState(400);
  const [baseProtein, setBaseProtein] = useState(30);
  const [extras, setExtras] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const addMeal = useFuelStore((s) => s.addMeal);
  const pop = useCheckPop(saved);

  const totals = mealTotals(baseKcal, baseProtein, extras);
  const empty = isEmptyMeal(totals);

  const handleSave = async () => {
    if (saving || saved || empty) return;
    setSaving(true);
    try {
      const meal = await addMeal({
        name: mealName(name, extras),
        calories: totals.kcal,
        proteinG: totals.protein,
        carbsG: totals.carbs,
        fatG: totals.fat,
        slot,
        source: "manual",
      });
      setSaved(true);
      await new Promise((r) => setTimeout(r, SAVED_HOLD_MS));
      close();
      void promptRebalanceIfOffPlan(meal.calories);
    } catch (err) {
      logger.warn("log_meal.save_failed", { message: errorMessage(err) });
      Alert.alert(LOG_MEAL.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  const ctaLabel = saved ? savedLine(totals) : saving ? LOG_MEAL.saving : LOG_MEAL.saveMeal;

  return (
    <View style={styles.root}>
      <ScreenScroll dockPad={false}>
        <View style={sx("mb-space-md flex-row items-center justify-between")}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={close}
            hitSlop={4}
            style={sx("h-10 w-10 items-center justify-center rounded-full border border-surface-container-high bg-surface-container-low")}
          >
            <X size={22} color={color.onSurface} />
          </Pressable>
          <Text style={sx("font-headline-sm text-headline-sm text-on-surface")}>{LOG_MEAL.title}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Save meal"
            accessibilityState={{ disabled: empty || saving, busy: saving }}
            disabled={empty || saving}
            onPress={() => void handleSave()}
            hitSlop={6}
            style={[sx("rounded-full bg-primary-fixed px-4 py-1.5"), empty ? styles.dim : null]}
          >
            <Text style={sx("font-label-bold text-label-md text-on-primary-fixed")}>{LOG_MEAL.save}</Text>
          </Pressable>
        </View>

        <SlotChips value={slot} onChange={setSlot} />

        <View style={sx("mt-4 flex-row gap-[10px]")}>
          {TILES.map(({ mode, label, Icon, lime }) => (
            <PressCard
              key={mode}
              accessibilityLabel={`${label} meal`}
              onPress={() => router.push(`/(tabs)/meal-snap?mode=${mode}`)}
              outerStyle={sx("flex-1")}
              style={[
                sx(`items-center justify-center gap-1.5 rounded ${
                  lime ? "bg-primary-fixed" : "border border-surface-container-high bg-surface-container-low"
                }`),
                styles.square,
              ]}
            >
              <Icon size={28} color={lime ? color.onPrimaryFixed : color.onSurface} />
              <Text style={sx(`font-label-bold text-label-md ${lime ? "text-on-primary-fixed" : "text-on-surface"}`)}>
                {label}
              </Text>
            </PressCard>
          ))}
        </View>

        <View style={sx("my-4 flex-row items-center gap-3")}>
          <View style={sx("h-px flex-1 bg-surface-container-high")} />
          <CapsLabel>{LOG_MEAL.orType}</CapsLabel>
          <View style={sx("h-px flex-1 bg-surface-container-high")} />
        </View>

        <TextInput
          accessibilityLabel={LOG_MEAL.name}
          value={name}
          onChangeText={setName}
          maxLength={80}
          returnKeyType="done"
          style={sx("h-[52px] rounded border border-surface-container-high bg-surface-container-low px-4 font-body text-body-md text-on-surface")}
          placeholderTextColor={color.outline}
          placeholder={LOG_MEAL.name}
        />

        <View style={sx("mt-4 flex-row gap-[10px]")}>
          <KcalStepper label={LOG_MEAL.kcal} value={baseKcal} step={KCAL_STEP} max={KCAL_MAX} onChange={setBaseKcal} />
          <KcalStepper
            label={LOG_MEAL.protein}
            unit="g"
            value={baseProtein}
            step={PROTEIN_STEP}
            max={PROTEIN_MAX}
            onChange={setBaseProtein}
          />
        </View>

        <CapsLabel style={sx("mb-2 mt-4")}>{LOG_MEAL.quickAdd}</CapsLabel>
        <QuickAddChips selected={extras} onToggle={(n) => setExtras((prev) => toggleAdd(prev, n))} />
      </ScreenScroll>

      <View style={[styles.footer, { paddingBottom: insets.bottom + space.sm }]}>
        <PressCard
          accessibilityLabel={saved ? `Saved. ${ctaLabel}` : LOG_MEAL.saveMeal}
          onPress={() => void handleSave()}
          style={[
            sx("h-14 flex-row items-center justify-center gap-2 rounded-full bg-primary-fixed"),
            empty ? styles.dim : null,
          ]}
        >
          <Animated.View style={saved ? pop : null}>
            <Check size={22} color={color.onPrimaryFixed} strokeWidth={3} />
          </Animated.View>
          <Text style={sx("font-headline-sm text-body-lg text-on-primary-fixed")} numberOfLines={1}>
            {ctaLabel}
          </Text>
        </PressCard>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.surface },
  footer: { paddingHorizontal: space.margin, paddingTop: space.sm, backgroundColor: color.surface },
  square: { aspectRatio: 1 },
  dim: { opacity: 0.5 },
});
