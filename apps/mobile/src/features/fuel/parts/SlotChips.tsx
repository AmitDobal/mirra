import { Apple, Moon, Sun, Sunrise } from "lucide-react-native";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import Animated from "react-native-reanimated";

import { LOG_MEAL } from "@/content/fuel";
import { sx } from "@/theme/sx";
import { color, space } from "@/theme/tokens";
import { useSelectSpring } from "@/ui/motion/micro";

export type MealSlotLabel = (typeof LOG_MEAL.slots)[number];

const ICONS = { Breakfast: Sunrise, Lunch: Sun, Dinner: Moon, Snack: Apple } as const;

const Chip = ({ slot, on, onPress }: { readonly slot: MealSlotLabel; readonly on: boolean; readonly onPress: () => void }) => {
  const spring = useSelectSpring(on);
  const Icon = ICONS[slot];
  return (
    <Animated.View style={spring}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={slot}
        accessibilityState={{ selected: on }}
        onPress={onPress}
        style={sx(`flex-row items-center gap-1.5 rounded-full border px-[14px] py-2 ${
          on ? "border-primary-fixed bg-primary-fixed" : "border-surface-container-high bg-surface-container-low"
        }`)}
      >
        <Icon size={16} color={on ? color.onPrimaryFixed : color.onSurfaceVariant} />
        <Text
          numberOfLines={1}
          style={sx(`font-label-bold text-label-md ${on ? "text-on-primary-fixed" : "text-on-surface-variant"}`)}
        >
          {slot}
        </Text>
      </Pressable>
    </Animated.View>
  );
};

type Props = { readonly value: MealSlotLabel; readonly onChange: (slot: MealSlotLabel) => void };

/** S51 meal slot pills (icon + label), edge-to-edge rail. Selection springs. */
export const SlotChips = ({ value, onChange }: Props) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.rail}>
    {LOG_MEAL.slots.map((s) => (
      <Chip key={s} slot={s} on={value === s} onPress={() => onChange(s)} />
    ))}
  </ScrollView>
);

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -space.margin, flexGrow: 0 },
  rail: { gap: space.sm, paddingHorizontal: space.margin },
});
