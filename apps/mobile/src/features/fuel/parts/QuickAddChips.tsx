import { ScrollView, Text } from "react-native";

import { sx } from "@/theme/sx";
import { PhotoThumb } from "@/ui/visual/PhotoThumb";
import { PressCard } from "@/ui/visual/PressCard";

import { MEAL_PHOTO } from "./meal-photo";

export const QUICK_ADDS = [
  { name: "Whey Shake", chip: "Whey +25g", calories: 120, proteinG: 25 },
  { name: "2 Large Eggs", chip: "2 eggs +12g", calories: 140, proteinG: 12 },
  { name: "Greek Yogurt", chip: "Yogurt +18g", calories: 150, proteinG: 18 },
] as const;

type Props = {
  readonly selected: readonly string[];
  readonly onToggle: (name: string) => void;
};

/** Photo chips (neutral oats photo, AMI-199). Selected = lime. */
export const QuickAddChips = ({ selected, onToggle }: Props) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
    {QUICK_ADDS.map((a) => {
      const on = selected.includes(a.name);
      return (
        <PressCard
          key={a.name}
          accessibilityLabel={`${on ? "Remove" : "Add"} ${a.name}`}
          onPress={() => onToggle(a.name)}
          style={sx(`flex-row items-center gap-space-sm rounded-full border py-1 pl-1 pr-space-md ${
            on ? "border-primary-fixed bg-primary-fixed" : "border-outline-variant bg-surface-container-low"
          }`)}
        >
          <PhotoThumb source={MEAL_PHOTO} size={32} />
          <Text
            style={sx(`font-label-bold text-label-md ${on ? "text-on-primary-fixed" : "text-on-surface"}`)}
            numberOfLines={1}
          >
            {a.chip}
          </Text>
        </PressCard>
      );
    })}
  </ScrollView>
);
