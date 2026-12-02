import { Check } from "lucide-react-native";
import { Text, View } from "react-native";

import { FUEL } from "@/content/fuel";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { PhotoThumb } from "@/ui/visual/PhotoThumb";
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
    accessibilityLabel={`${meal.name}. Tap for details, long press to edit or delete`}
    onPress={onPress}
    onLongPress={onLongPress}
    outerStyle={sx("mb-space-sm")}
    style={sx("flex-row items-center gap-space-sm rounded-lg bg-surface-container-low p-space-sm")}
  >
    <PhotoThumb source={MEAL_PHOTO} size={48} shape="tile" accessibilityLabel={meal.name} />
    <View style={sx("min-w-0 flex-1")}>
      <Text style={sx("font-headline-semi text-body-lg text-on-surface")} numberOfLines={1}>
        {meal.name}
      </Text>
      <Text style={sx("font-body text-body-sm text-on-surface-variant")} numberOfLines={1}>
        {meal.slot} · {meal.time} · {Math.round(meal.proteinG)}g P
      </Text>
    </View>
    <Text style={sx("font-label-bold text-label-lg text-on-surface")}>{meal.calories}</Text>
    <View style={sx("h-7 w-7 items-center justify-center rounded-full bg-primary-fixed")}>
      <Check size={16} color={color.onPrimaryFixed} strokeWidth={3} />
    </View>
  </PressCard>
);

type Props = {
  readonly meals: readonly LocalMeal[];
  readonly onOpen: (meal: LocalMeal) => void;
  readonly onActions: (meal: LocalMeal) => void;
  readonly onSnap: () => void;
};

/** S50 `Logged` list: tile thumb, name, slot line, kcal, check. Empty → one line + `Snap one`. */
export const LoggedList = ({ meals, onOpen, onActions, onSnap }: Props) => (
  <View>
    <View style={sx("mb-space-sm mt-space-md flex-row items-center justify-between")}>
      <Text style={sx("font-headline text-headline-md text-on-surface")}>{FUEL.logged}</Text>
      <Text style={sx("font-label-bold text-label-lg text-secondary")}>{meals.length}</Text>
    </View>
    {meals.length === 0 ? (
      <PressCard
        accessibilityLabel={FUEL.snapOne}
        onPress={onSnap}
        style={sx("flex-row items-center justify-between rounded-lg bg-surface-container-low p-space-md")}
      >
        <Text style={sx("font-body-medium text-body-md text-on-surface-variant")}>{FUEL.emptyMeals}</Text>
        <View style={sx("rounded-full bg-primary-fixed px-3 py-1.5")}>
          <CapsLabel tone="dark">{FUEL.snapOne}</CapsLabel>
        </View>
      </PressCard>
    ) : (
      meals.map((meal) => (
        <Row key={meal.id} meal={meal} onPress={() => onOpen(meal)} onLongPress={() => onActions(meal)} />
      ))
    )}
  </View>
);
