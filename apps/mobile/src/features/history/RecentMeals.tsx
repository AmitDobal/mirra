import { Pressable, ScrollView, Text, View } from "react-native";

import { HISTORY } from "@/content/history";
import { MEAL_PHOTO } from "@/features/fuel/parts/meal-photo";
import type { Meal } from "@/lib/api";
import { sx } from "@/theme/sx";
import { space } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { PhotoThumb } from "@/ui/visual/PhotoThumb";
import { PressCard } from "@/ui/visual/PressCard";

import { NA } from "./history-model";

const CARD_W = 160;

/** Rail card: round thumb over name + lime kcal (s54). Photo is the neutral oats bowl (AMI-199). */
const MealCard = ({ meal, onPress }: { readonly meal: Meal; readonly onPress: (m: Meal) => void }) => (
  <PressCard
    accessibilityLabel={`${meal.name}, ${meal.kcal > 0 ? `${meal.kcal} kcal` : NA}. Tap for details`}
    onPress={() => onPress(meal)}
    outerStyle={{ width: CARD_W }}
    style={sx("rounded-[24px] border border-surface-container-high bg-surface-container-low p-3")}
  >
    <View style={sx("mb-[10px]")}>
      <PhotoThumb source={MEAL_PHOTO} size={44} />
    </View>
    <Text numberOfLines={1} style={sx("font-headline-semi text-body-md text-on-surface")}>
      {meal.name}
    </Text>
    <Text style={[sx("mt-[2px] font-label text-label-md text-primary-fixed"), { fontVariant: ["tabular-nums"] }]}>
      {meal.kcal > 0 ? `${meal.kcal} kcal` : NA}
    </Text>
  </PressCard>
);

type Props = {
  readonly meals: readonly Meal[];
  readonly expanded: boolean;
  readonly hasMore: boolean;
  readonly onSeeAll: () => void;
  readonly onPressMeal: (meal: Meal) => void;
  readonly onSnap: () => void;
};

/** `Meals` + `ALL →` and a horizontal photo rail of the newest logged meals (`GET /v1/meals`). */
export const RecentMeals = ({ meals, expanded, hasMore, onSeeAll, onPressMeal, onSnap }: Props) => (
  <View>
    <View style={sx("mb-3 flex-row items-center justify-between")}>
      <Text accessibilityRole="header" style={sx("font-headline text-headline-sm text-on-surface")}>
        {HISTORY.meals}
      </Text>
      {!expanded && hasMore ? (
        <Pressable accessibilityRole="button" accessibilityLabel="See all meals" hitSlop={12} onPress={onSeeAll}>
          <CapsLabel tone="lime">{HISTORY.all}</CapsLabel>
        </Pressable>
      ) : null}
    </View>
    {meals.length === 0 ? (
      <PressCard
        accessibilityLabel={`${HISTORY.emptyMeals} ${HISTORY.snapOne}`}
        onPress={onSnap}
        style={sx(
          "flex-row items-center gap-3 rounded-[24px] border border-surface-container-high bg-surface-container-low p-3",
        )}
      >
        <Text numberOfLines={1} style={sx("min-w-0 flex-1 font-body-medium text-body-md text-on-surface-variant")}>
          {HISTORY.emptyMeals}
        </Text>
        <View style={sx("rounded-full bg-primary-fixed px-3 py-1.5")}>
          <CapsLabel tone="dark">{HISTORY.snapOne}</CapsLabel>
        </View>
      </PressCard>
    ) : (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        // Bleed to the screen edges like Stitch (`px-5` rail inside the 20 pt page margin).
        style={{ marginHorizontal: -space.margin }}
        contentContainerStyle={{ paddingHorizontal: space.margin, gap: 12 }}
      >
        {meals.map((m) => (
          <MealCard key={m.id} meal={m} onPress={onPressMeal} />
        ))}
      </ScrollView>
    )}
  </View>
);
