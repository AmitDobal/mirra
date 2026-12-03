import { router } from "expo-router";
import { CalendarSync, Dumbbell, Repeat, Utensils, type LucideIcon } from "lucide-react-native";
import { memo } from "react";
import { StyleSheet, View } from "react-native";

import { planChatCopy } from "@/content/plan-chat";
import { mealPlanBuildIntent } from "@/features/fuel/meal-plan-intent";
import { MEAL_PLAN_HREF, MY_WORKOUTS_ASK_HREF } from "@/features/guide/open-entry";
import { grid, tone } from "@/theme/r5";
import { Chip } from "@/ui/kit";

import { teachChips, type TeachChipId } from "./plan-chat-view";

const ICON: Record<TeachChipId, LucideIcon> = {
  plan: CalendarSync,
  meals: Utensils,
  swap: Repeat,
  workout: Dumbbell,
};

type Props = {
  /** Today's workout title (`Push day`); null on a rest day or before the plan loads. */
  readonly todayTitle: string | null;
  /** The swap chip is a real coach message: it is sent, and the answer is a proposal card. */
  readonly onSend: (message: string) => void;
  readonly disabled: boolean;
};

/**
 * The four teaching chips on an empty chat (spec r6-discoverability §7): they show what Volt
 * can do. Three open the dedicated screen (rebuild preview, Fuel's plan, the workout builder)
 * so the result is predictable; one sends a message. Every tap is an explicit one, and the
 * chat itself is Pro only, so no chip can reach AI for a free account.
 */
export const TeachChips = memo(({ todayTitle, onSend, disabled }: Props) => {
  const run = (id: TeachChipId, label: string) => {
    if (id === "plan") return router.push("/(tabs)/rebuild");
    if (id === "meals") {
      // This tap is the explicit AI tap: Fuel's plan section takes the request once and builds.
      mealPlanBuildIntent.request();
      return router.push(MEAL_PLAN_HREF);
    }
    if (id === "workout") return router.push(MY_WORKOUTS_ASK_HREF);
    onSend(label);
  };
  return (
    <View style={styles.wrap}>
      {teachChips(todayTitle, planChatCopy.teach).map(({ id, label }) => {
        const Icon = ICON[id];
        return (
          <Chip
            key={id}
            label={label}
            disabled={disabled}
            icon={<Icon size={16} color={tone.textMuted} strokeWidth={2} />}
            onPress={() => run(id, label)}
          />
        );
      })}
    </View>
  );
});
TeachChips.displayName = "TeachChips";

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: grid.x2 },
});
