import { useIsFocused } from "expo-router";
import { Check } from "lucide-react-native";
import { Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { FUEL } from "@/content/fuel";
import { Volt } from "@/features/volt";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { PhotoThumb } from "@/ui/visual/PhotoThumb";
import { entrance } from "@/ui/motion/entrance";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";
import { PressCard } from "@/ui/visual/PressCard";

import type { LocalMeal } from "../fuel-store";
import { MEAL_PHOTO } from "./meal-photo";

type RowProps = {
  readonly meal: LocalMeal;
  readonly onPress: () => void;
  readonly onLongPress: () => void;
};

const Row = ({ meal, onPress, onLongPress }: RowProps) => (
  <PressCard
    accessibilityLabel={`${meal.name}, ${meal.calories} kcal. Tap for details, long press to edit or delete`}
    onPress={onPress}
    onLongPress={onLongPress}
    outerStyle={sx("mb-space-sm")}
    style={sx(
      "flex-row items-center gap-3 rounded-[24px] border border-surface-container-high bg-surface-container-low p-3",
    )}
  >
    <PhotoThumb
      source={MEAL_PHOTO}
      size={48}
      shape="tile"
      accessibilityLabel={meal.name}
    />
    <View style={sx("min-w-0 flex-1")}>
      <Text
        style={sx("font-body-semi text-body-lg text-on-surface")}
        numberOfLines={1}
      >
        {meal.name}
      </Text>
      <Text
        style={sx("font-body text-body-sm text-on-surface-variant")}
        numberOfLines={1}
      >
        {meal.slot} · {meal.time} · {Math.round(meal.proteinG)}g P
      </Text>
    </View>
    <Text style={sx("font-label-bold text-label-lg text-on-surface")}>
      {meal.calories}
    </Text>
    <View
      style={sx(
        "h-6 w-6 items-center justify-center rounded-full bg-primary-fixed",
      )}
    >
      <Check size={14} color={color.onPrimaryFixed} strokeWidth={3} />
    </View>
  </PressCard>
);

/** Empty day: Volt sm (idle, paused off-screen), `No meals yet.` + lime `Snap one`. */
const Empty = ({ onSnap }: { readonly onSnap: () => void }) => {
  const focused = useIsFocused();
  return (
    <PressCard
      accessibilityLabel={`${FUEL.emptyMeals} ${FUEL.snapOne}`}
      onPress={onSnap}
      style={sx(
        "flex-row items-center gap-3 rounded-[24px] border border-surface-container-high bg-surface-container-low p-3",
      )}
    >
      <Volt size="sm" state="idle" paused={!focused} />
      <Text
        style={sx(
          "min-w-0 flex-1 font-body-medium text-body-md text-on-surface-variant",
        )}
        numberOfLines={1}
      >
        {FUEL.emptyMeals}
      </Text>
      <View style={sx("rounded-full bg-primary-fixed px-3 py-1.5")}>
        <CapsLabel tone="dark">{FUEL.snapOne}</CapsLabel>
      </View>
    </PressCard>
  );
};

type Props = {
  readonly meals: readonly LocalMeal[];
  readonly onOpen: (meal: LocalMeal) => void;
  readonly onActions: (meal: LocalMeal) => void;
  readonly onSnap: () => void;
};

/** S50 `Logged` list: tile thumb, name, slot line, kcal, check. Empty → Volt + one line + `Snap one`. */
export const LoggedList = ({ meals, onOpen, onActions, onSnap }: Props) => {
  const reduced = useReducedMotion();
  return (
    <View>
      <View style={sx("mb-3 flex-row items-center justify-between")}>
        <Text style={sx("font-headline text-headline-md text-on-surface")}>
          {FUEL.logged}
        </Text>
        <Text style={sx("font-label-bold text-label-lg text-secondary")}>
          {meals.length}
        </Text>
      </View>
      {meals.length === 0 ? (
        <Empty onSnap={onSnap} />
      ) : (
        meals.map((meal, i) => (
          // New rows (a meal logged from Log meal / Snap) rise in; first 6 only, none under reduced motion.
          <Animated.View key={meal.id} entering={entrance(i, reduced)}>
            <Row
              meal={meal}
              onPress={() => onOpen(meal)}
              onLongPress={() => onActions(meal)}
            />
          </Animated.View>
        ))
      )}
    </View>
  );
};
