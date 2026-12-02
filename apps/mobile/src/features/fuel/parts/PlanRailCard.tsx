import { Check } from "lucide-react-native";
import { View } from "react-native";

import { FUEL } from "@/content/fuel";
import type { PlannedMeal } from "@/lib/api";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { useCheckPop } from "@/ui/motion/micro";
import Animated from "react-native-reanimated";
import { RailCard } from "@/ui/visual/RailCard";

import { isPlannedOpen } from "../meal-plan-store";
import { MEAL_PHOTO } from "./meal-photo";

type Props = {
  readonly meal: PlannedMeal;
  readonly busy: boolean;
  readonly onLog: (meal: PlannedMeal) => void;
  readonly onOpen: (meal: PlannedMeal) => void;
  readonly onMenu: (meal: PlannedMeal) => void;
};

/** One plan card on the rail: open = lime `Log` (tap logs), logged = check pop, skipped = muted. */
export const PlanRailCard = ({ meal, busy, onLog, onOpen, onMenu }: Props) => {
  const open = isPlannedOpen(meal);
  const logged = meal.status === "logged";
  const pop = useCheckPop(logged);
  const sub = open ? FUEL.log : logged ? "" : FUEL.skipped;
  return (
    <View pointerEvents={busy ? "none" : "auto"} style={{ opacity: busy ? 0.5 : open || logged ? 1 : 0.6 }}>
      <RailCard
        photo={MEAL_PHOTO}
        title={meal.title}
        sub={logged ? "Done" : sub}
        caption={`${meal.slot} · ${meal.fit === "approx" ? "~" : ""}${meal.kcal} kcal`}
        accessibilityLabel={`${meal.title}, ${meal.kcal} kcal. ${open ? "Tap to log, long press for more" : meal.status}`}
        onPress={() => (open ? onLog(meal) : onOpen(meal))}
        onLongPress={() => onMenu(meal)}
      />
      {logged ? (
        <Animated.View
          pointerEvents="none"
          style={[
            sx("absolute right-2 top-2 h-6 w-6 items-center justify-center rounded-full bg-primary-fixed"),
            pop,
          ]}
        >
          <Check size={14} color={color.onPrimaryFixed} strokeWidth={3} />
        </Animated.View>
      ) : null}
    </View>
  );
};
