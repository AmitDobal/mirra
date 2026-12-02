import {
  Apple,
  Citrus,
  Droplet,
  Drumstick,
  Egg,
  Fish,
  Leaf,
  type LucideIcon,
  Milk,
  Pencil,
  Utensils,
  Wheat,
} from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { RESULT } from "@/content/meal-snap";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { IconTile } from "@/ui/visual/IconTile";

import type { SnapIngredient } from "./snap-model";

/** Ingredient icons (s53 README: icons, not plate crops). No red-meat glyph (AMI-199): generic utensils. */
const ICONS: readonly (readonly [RegExp, LucideIcon])[] = [
  [/chicken|turkey|poultry/i, Drumstick],
  [/fish|salmon|tuna|shrimp|prawn/i, Fish],
  [/egg/i, Egg],
  [/rice|pasta|noodle|bread|oat|quinoa|wheat|grain|tortilla|potato|roti|chapati|dal/i, Wheat],
  [/oil|butter|ghee|sauce|dressing|glaze|mayo/i, Droplet],
  [/milk|yogurt|yoghurt|curd|cheese|paneer|cream/i, Milk],
  [/avocado|lime|lemon|orange|fruit|berry/i, Citrus],
  [/apple|banana|mango/i, Apple],
  [/broccoli|salad|lettuce|spinach|kale|vegetable|greens|pepper|tomato/i, Leaf],
];

export const iconFor = (name: string): LucideIcon => ICONS.find(([re]) => re.test(name))?.[1] ?? Utensils;

type Props = {
  readonly ingredients: readonly SnapIngredient[];
  readonly onEdit: (id: string) => void;
  readonly onAdd: () => void;
};

/** s53 `On the plate`: header + `+ ADD`, one card of 60 pt rows with a gram chip (opens portion sheet). */
export const PlateRows = ({ ingredients, onEdit, onAdd }: Props) => (
  <View>
    <View style={sx("mx-5 mt-5 flex-row items-center justify-between")}>
      <Text accessibilityRole="header" style={sx("font-headline-md text-headline-md text-on-surface")}>
        {RESULT.onPlate}
      </Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Add ingredient" onPress={onAdd} hitSlop={10}>
        <Text style={sx("font-label-caps text-label-caps text-primary-fixed")}>{RESULT.add}</Text>
      </Pressable>
    </View>
    <View style={[sx("mx-5 mt-3 overflow-hidden rounded-md border border-surface-container-high bg-surface-container-low")]}>
      {ingredients.length === 0 ? (
        <Text style={sx("px-4 py-5 font-body-md text-body-md text-on-surface-variant")}>{RESULT.noItems}</Text>
      ) : null}
      {ingredients.map((i, n) => (
        <View key={i.id} style={[styles.row, n > 0 && styles.divider]}>
          <IconTile icon={iconFor(i.name)} size={40} />
          <View style={styles.body}>
            <Text numberOfLines={1} style={sx("font-label-lg text-label-lg text-on-surface")}>
              {i.name}
            </Text>
            <Text style={[sx("font-body-sm text-body-sm text-on-surface-variant"), styles.num]}>
              {`${Math.round(i.kcal)} kcal`}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${i.name}, ${i.grams ?? "unknown"} grams. Adjust portion`}
            onPress={() => onEdit(i.id)}
            hitSlop={6}
            style={sx("flex-row items-center gap-1.5 rounded-full bg-surface-container-high px-3 py-1")}
          >
            <Text style={[sx("font-label-md text-label-md text-on-surface"), styles.num]}>
              {i.grams !== null ? `${i.grams} g` : "— g"}
            </Text>
            <Pencil size={14} color={color.onSurfaceVariant} />
          </Pressable>
        </View>
      ))}
    </View>
  </View>
);

const styles = StyleSheet.create({
  row: { height: 60, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16 },
  divider: { borderTopWidth: 1, borderTopColor: color.surfaceContainerHigh },
  body: { flex: 1, minWidth: 0 },
  num: { fontVariant: ["tabular-nums"] },
});
