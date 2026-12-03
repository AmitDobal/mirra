import { router } from "expo-router";
import { Check, Images, Mic } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import { Alert, StyleSheet, TextInput, View } from "react-native";

import { LOG_MEAL } from "@/content/fuel";
import { errorMessage, logger } from "@/lib/logger";
import { useIsPro } from "@/stores/pro-access";
import { grid, layout, radii, text, tone } from "@/theme/r5";
import { Button, Card, Chip, Cutout, Enter, Screen, ScreenHeader, Tag, Txt, buttonInk } from "@/ui/kit";

import { useFuelStore } from "./fuel-store";
import { openMealScan } from "./open-scan";
import type { ScanMode } from "./parts/fuel-model";
import { KcalStepper } from "./parts/KcalStepper";
import {
  isEmptyMeal,
  KCAL_MAX,
  KCAL_STEP,
  mealName,
  mealTotals,
  PROTEIN_MAX,
  PROTEIN_STEP,
  QUICK_ADDS,
  savedLine,
  slotForHour,
  toggleAdd,
} from "./parts/log-meal-model";
import { promptRebalanceIfOffPlan } from "./rebalance-prompt";

type MealSlotLabel = (typeof LOG_MEAL.slots)[number];

/** Time the saved state stays up before the screen closes. */
const SAVED_HOLD_MS = 700;

const MODES: readonly { readonly mode: ScanMode; readonly label: string; readonly picture: ReactNode }[] = [
  { mode: "camera", label: LOG_MEAL.snap, picture: <Cutout name="bowl" size={48} /> },
  { mode: "gallery", label: LOG_MEAL.photo, picture: <Images size={28} color={tone.text} /> },
  { mode: "describe", label: LOG_MEAL.describe, picture: <Mic size={28} color={tone.text} /> },
];

/** Back to Fuel; deep links with no history land on the Fuel tab. */
const close = () => (router.canGoBack() ? router.back() : router.replace("/(tabs)/fuel"));

/**
 * Log meal (spec r5-revamp §8): "Add what I ate". Meal type, three scan tiles (AI, Pro only,
 * gated in `openMealScan`), or type it by hand (free). One `Save meal` in the sticky zone
 * (audit F-03: there were two save buttons).
 */
export const LogMealScreen = () => {
  const [slot, setSlot] = useState<MealSlotLabel>(() => slotForHour(new Date().getHours()));
  const [name, setName] = useState("");
  const [baseKcal, setBaseKcal] = useState(400);
  const [baseProtein, setBaseProtein] = useState(30);
  const [extras, setExtras] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const addMeal = useFuelStore((s) => s.addMeal);
  const pro = useIsPro();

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

  return (
    <Screen
      header={<ScreenHeader variant="modal" title={LOG_MEAL.title} onBack={close} />}
      footer={
        <>
          <Txt role="bodySm" ink="muted" center numberOfLines={1}>
            {`${totals.kcal.toLocaleString("en-US")} kcal · ${savedLine(totals)}`}
          </Txt>
          <Button
            label={saved ? LOG_MEAL.saved : LOG_MEAL.saveMeal}
            accessibilityLabel={saved ? LOG_MEAL.saved : LOG_MEAL.saveMeal}
            icon={saved ? <Check size={18} color={buttonInk("primary")} strokeWidth={3} /> : undefined}
            iconLeading
            loading={saving && !saved}
            disabled={empty}
            onPress={() => void handleSave()}
          />
        </>
      }
    >
      <View style={styles.sections}>
        <Enter index={0} style={styles.wrap}>
          {LOG_MEAL.slots.map((s) => (
            <Chip key={s} label={s} selected={slot === s} onPress={() => setSlot(s)} />
          ))}
        </Enter>

        <Enter index={1} style={styles.tiles}>
          {MODES.map(({ mode, label, picture }) => (
            <Card
              key={mode}
              tone="raised"
              accessibilityLabel={`${label} meal${pro ? "" : ", part of Pro"}`}
              onPress={() => openMealScan(mode)}
              style={styles.tile}
            >
              <View style={styles.tileBody}>
                <View style={styles.picture}>{picture}</View>
                <Txt role="buttonSm" ink="strong" numberOfLines={1}>
                  {label}
                </Txt>
                {pro ? null : <Tag tone="lilac" label="Pro" />}
              </View>
            </Card>
          ))}
        </Enter>

        <Enter index={2} style={styles.group}>
          <Txt role="label">{LOG_MEAL.orType}</Txt>
          <TextInput
            accessibilityLabel={LOG_MEAL.name}
            value={name}
            onChangeText={setName}
            maxLength={80}
            returnKeyType="done"
            maxFontSizeMultiplier={1.3}
            style={styles.input}
            placeholderTextColor={tone.textMuted}
            placeholder={LOG_MEAL.name}
          />
          <KcalStepper label="Calories" unit="kcal" value={baseKcal} step={KCAL_STEP} max={KCAL_MAX} onChange={setBaseKcal} />
          <KcalStepper
            label={LOG_MEAL.protein}
            unit="grams"
            value={baseProtein}
            step={PROTEIN_STEP}
            max={PROTEIN_MAX}
            onChange={setBaseProtein}
          />
        </Enter>

        <Enter index={3} style={styles.group}>
          <Txt role="label">{LOG_MEAL.quickAdd}</Txt>
          <View style={styles.wrap}>
            {QUICK_ADDS.map((a) => {
              const on = extras.includes(a.name);
              return (
                <Chip
                  key={a.name}
                  label={a.chip}
                  selected={on}
                  accessibilityLabel={`${on ? "Remove" : "Add"} ${a.name}, ${a.proteinG} grams protein`}
                  onPress={() => setExtras((prev) => toggleAdd(prev, a.name))}
                />
              );
            })}
          </View>
        </Enter>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  sections: { gap: layout.section },
  group: { gap: layout.gutter },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: grid.x2 },
  tiles: { flexDirection: "row", gap: layout.gutter },
  tile: { flex: 1 },
  tileBody: { alignItems: "center", gap: grid.x2 },
  picture: { height: 48, alignItems: "center", justifyContent: "center" },
  input: {
    ...text.body,
    height: layout.cta,
    borderRadius: radii.tile,
    paddingHorizontal: grid.x4,
    backgroundColor: tone.field,
    color: tone.text,
  },
});
