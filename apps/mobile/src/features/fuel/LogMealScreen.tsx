import { router } from "expo-router";
import { Apple, Camera, Check, Images, Mic, Moon, Sun, Sunrise, X } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";

import { LOG_MEAL } from "@/content/fuel";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { useCheckPop } from "@/ui/motion/micro";
import { ScreenScroll } from "@/ui/ScreenScroll";
import { PressCard } from "@/ui/visual/PressCard";

import { useFuelStore } from "./fuel-store";
import { KcalStepper } from "./parts/KcalStepper";
import { QuickAddChips, QUICK_ADDS } from "./parts/QuickAddChips";
import { promptRebalanceIfOffPlan } from "./rebalance-prompt";

const SLOT_ICONS = { Breakfast: Sunrise, Lunch: Sun, Dinner: Moon, Snack: Apple } as const;

const TILES = [
  { mode: "camera", label: LOG_MEAL.snap, Icon: Camera, lime: true },
  { mode: "gallery", label: LOG_MEAL.photo, Icon: Images, lime: false },
  { mode: "describe", label: LOG_MEAL.describe, Icon: Mic, lime: false },
] as const;

/** S51 Log meal v3 — SQLite + API write-through. */
export const LogMealScreen = () => {
  const [slot, setSlot] = useState<(typeof LOG_MEAL.slots)[number]>("Breakfast");
  const [name, setName] = useState("");
  const [baseKcal, setBaseKcal] = useState(400);
  const [baseProtein, setBaseProtein] = useState(30);
  const [extras, setExtras] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const addMeal = useFuelStore((s) => s.addMeal);
  const pop = useCheckPop(saved);

  const picked = QUICK_ADDS.filter((a) => extras.includes(a.name));
  const kcal = baseKcal + picked.reduce((n, a) => n + a.calories, 0);
  const protein = baseProtein + picked.reduce((n, a) => n + a.proteinG, 0);
  const carbs = Math.max(0, Math.round(((kcal - protein * 4) * 0.55) / 4));
  const fats = Math.max(0, Math.round((kcal - protein * 4 - carbs * 4) / 9));

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    const base = name.trim() || "Manual meal";
    const meal = await addMeal({
      name: extras.length ? `${base} + adds` : base,
      calories: kcal,
      proteinG: protein,
      carbsG: carbs,
      fatG: fats,
      slot,
      source: "manual",
    });
    setSaved(true);
    await new Promise((r) => setTimeout(r, 350));
    setSaving(false);
    router.back();
    void promptRebalanceIfOffPlan(meal.calories);
  };

  const toggleAdd = (n: string) =>
    setExtras((prev) => (prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n]));

  return (
    <ScreenScroll dockPad={false}>
      <View style={sx("mb-space-md flex-row items-center justify-between")}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancel"
          onPress={() => router.back()}
          style={sx("h-11 w-11 items-center justify-center rounded-full bg-surface-container-high")}
        >
          <X size={22} color={color.onSurface} />
        </Pressable>
        <Text style={sx("font-headline-sm text-headline-sm text-on-surface")}>{LOG_MEAL.title}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Save"
          onPress={() => void handleSave()}
          style={sx("h-10 items-center justify-center rounded-full bg-primary-fixed px-space-md")}
        >
          <Text style={sx("font-label-bold text-label-lg text-on-primary-fixed")}>
            {saving ? "…" : LOG_MEAL.save}
          </Text>
        </Pressable>
      </View>

      <View style={sx("mb-space-md flex-row gap-space-xs")}>
        {LOG_MEAL.slots.map((s) => {
          const Icon = SLOT_ICONS[s];
          const on = slot === s;
          return (
            <Pressable
              key={s}
              accessibilityRole="button"
              accessibilityLabel={s}
              accessibilityState={{ selected: on }}
              onPress={() => setSlot(s)}
              style={sx(`min-w-0 flex-1 flex-row items-center justify-center gap-1 rounded-full border py-2 ${
                on ? "border-primary-fixed bg-primary-fixed" : "border-outline-variant bg-surface-container-low"
              }`)}
            >
              <Icon size={15} color={on ? color.onPrimaryFixed : color.onSurfaceVariant} />
              {on ? (
                <Text numberOfLines={1} style={sx("font-label-bold text-label-md text-on-primary-fixed")}>
                  {s}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <View style={sx("mb-space-md flex-row gap-space-sm")}>
        {TILES.map(({ mode, label, Icon, lime }) => (
          <PressCard
            key={mode}
            accessibilityLabel={`${label} meal`}
            onPress={() => router.push(`/(tabs)/meal-snap?mode=${mode}`)}
            outerStyle={sx("flex-1")}
            style={sx(`h-28 items-center justify-center gap-space-sm rounded-lg ${
              lime ? "bg-primary-fixed" : "border border-outline-variant bg-surface-container-low"
            }`)}
          >
            <Icon size={28} color={lime ? color.onPrimaryFixed : color.onSurface} />
            <Text
              style={sx(`font-label-bold text-label-lg ${lime ? "text-on-primary-fixed" : "text-on-surface"}`)}
            >
              {label}
            </Text>
          </PressCard>
        ))}
      </View>

      <View style={sx("mb-space-md flex-row items-center gap-space-sm")}>
        <View style={sx("h-px flex-1 bg-outline-variant")} />
        <CapsLabel>{LOG_MEAL.orType}</CapsLabel>
        <View style={sx("h-px flex-1 bg-outline-variant")} />
      </View>

      <TextInput
        accessibilityLabel="Meal name"
        value={name}
        onChangeText={setName}
        style={sx("mb-space-sm rounded-full border border-outline-variant bg-surface-container-low px-space-md py-space-sm font-body-medium text-body-lg text-on-surface")}
        placeholderTextColor={color.onSurfaceVariant}
        placeholder={LOG_MEAL.name}
      />

      <View style={sx("mb-space-md flex-row gap-space-sm")}>
        <KcalStepper label={LOG_MEAL.kcal} value={baseKcal} step={50} max={5000} onChange={setBaseKcal} />
        <KcalStepper label={LOG_MEAL.protein} unit="g" value={baseProtein} step={5} max={500} onChange={setBaseProtein} />
      </View>

      <CapsLabel style={sx("mb-space-sm")}>{LOG_MEAL.quickAdd}</CapsLabel>
      <QuickAddChips selected={extras} onToggle={toggleAdd} />

      <PressCard
        accessibilityLabel="Save meal"
        onPress={() => void handleSave()}
        outerStyle={sx("mt-space-lg")}
        style={sx("h-14 flex-row items-center justify-center gap-space-sm rounded-full bg-primary-fixed")}
      >
        <Animated.View style={pop}>
          <Check size={22} color={color.onPrimaryFixed} strokeWidth={3} />
        </Animated.View>
        <Text style={sx("font-label-bold text-label-lg text-on-primary-fixed")}>
          {saving ? LOG_MEAL.saving : LOG_MEAL.saveMeal}
        </Text>
      </PressCard>
    </ScreenScroll>
  );
};
