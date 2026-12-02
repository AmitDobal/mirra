import { Check } from "lucide-react-native";
import { Image, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { FUEL } from "@/content/fuel";
import type { PlannedMeal } from "@/lib/api";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { useCheckPop } from "@/ui/motion/micro";
import { PressCard } from "@/ui/visual/PressCard";

import { railBadge } from "./fuel-model";
import { MEAL_PHOTO } from "./meal-photo";

export const RAIL_CARD_W = 150;

type Props = {
  readonly meal: PlannedMeal;
  readonly busy: boolean;
  readonly onLog: (meal: PlannedMeal) => void;
  readonly onOpen: (meal: PlannedMeal) => void;
  readonly onMenu: (meal: PlannedMeal) => void;
};

/** S50 plan card: photo with slot chip + corner badge (lime `Log` = open, check = logged), title, kcal. */
export const PlanRailCard = ({ meal, busy, onLog, onOpen, onMenu }: Props) => {
  const badge = railBadge(meal.status);
  const pop = useCheckPop(badge === "check");
  const open = badge === "log";
  return (
    <View pointerEvents={busy ? "none" : "auto"} style={{ opacity: busy ? 0.5 : badge === "none" ? 0.6 : 1 }}>
      <PressCard
        accessibilityLabel={`${meal.title}, ${meal.kcal} kcal. ${open ? "Tap to log, long press for more" : meal.status}`}
        onPress={() => (open ? onLog(meal) : onOpen(meal))}
        onLongPress={() => onMenu(meal)}
        outerStyle={{ width: RAIL_CARD_W }}
        style={sx("rounded-[24px] border border-surface-container-high bg-surface-container-low p-3")}
      >
        <View style={sx("h-28 w-full overflow-hidden rounded-[20px] bg-surface-container-highest")}>
          <Image source={MEAL_PHOTO} resizeMode="cover" style={styles.photo} accessibilityIgnoresInvertColors />
          <View style={sx("absolute left-2 top-2 rounded-full bg-surface-container-lowest/80 px-2 py-[2px]")}>
            <CapsLabel numberOfLines={1} style={sx("text-on-surface")}>
              {meal.slot}
            </CapsLabel>
          </View>
          {open ? (
            <View style={sx("absolute right-2 top-2 rounded-full bg-primary-fixed px-2 py-[2px]")}>
              <Text style={sx("font-label-bold text-label-md text-on-primary-fixed")}>{FUEL.log}</Text>
            </View>
          ) : null}
          {badge === "check" ? (
            <Animated.View
              style={[
                sx("absolute right-2 top-2 h-5 w-5 items-center justify-center rounded-full bg-primary-fixed"),
                pop,
              ]}
            >
              <Check size={13} color={color.onPrimaryFixed} strokeWidth={3} />
            </Animated.View>
          ) : null}
        </View>
        <Text style={sx("mt-2 font-body-semi text-label-lg text-on-surface")} numberOfLines={1}>
          {meal.title}
        </Text>
        <Text style={sx("mt-[2px] font-body text-body-sm text-on-surface-variant")} numberOfLines={1}>
          {meal.fit === "approx" ? "~" : ""}
          {meal.kcal} kcal
        </Text>
      </PressCard>
    </View>
  );
};

const styles = StyleSheet.create({ photo: { width: "100%", height: "100%" } });
