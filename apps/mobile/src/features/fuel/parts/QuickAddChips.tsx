import { ScrollView, StyleSheet, Text } from "react-native";

import { sx } from "@/theme/sx";
import { space } from "@/theme/tokens";
import { PhotoThumb } from "@/ui/visual/PhotoThumb";
import { PressCard } from "@/ui/visual/PressCard";

import { QUICK_ADDS } from "./log-meal-model";
import { MEAL_PHOTO } from "./meal-photo";

type Props = {
  readonly selected: readonly string[];
  readonly onToggle: (name: string) => void;
};

/** S51 photo chips (neutral oats photo, AMI-199), edge-to-edge rail. Selected = lime. */
export const QuickAddChips = ({ selected, onToggle }: Props) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    style={styles.bleed}
    contentContainerStyle={styles.rail}
  >
    {QUICK_ADDS.map((a) => {
      const on = selected.includes(a.name);
      return (
        <PressCard
          key={a.name}
          accessibilityLabel={`${on ? "Remove" : "Add"} ${a.name}, ${a.proteinG} grams protein`}
          onPress={() => onToggle(a.name)}
          style={sx(`flex-row items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 ${
            on ? "border-primary-fixed bg-primary-fixed" : "border-surface-container-high bg-surface-container-low"
          }`)}
        >
          <PhotoThumb source={MEAL_PHOTO} size={28} />
          <Text
            style={sx(`font-label text-label-md ${on ? "text-on-primary-fixed" : "text-on-surface"}`)}
            numberOfLines={1}
          >
            {a.chip}
          </Text>
        </PressCard>
      );
    })}
  </ScrollView>
);

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -space.margin },
  rail: { gap: space.sm, paddingHorizontal: space.margin, paddingBottom: space.xs },
});
