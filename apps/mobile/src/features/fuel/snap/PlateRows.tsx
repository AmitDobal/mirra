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
  Utensils,
  Wheat,
} from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { RESULT } from "@/content/meal-snap";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Button, Card, ListRow, Txt } from "@/ui/kit";

import type { SnapIngredient } from "./snap-model";

/** Ingredient icons, not plate crops. No red-meat glyph (AMI-199): generic utensils. */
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

/**
 * `On the plate`: one same-height row per item. The whole row opens the portion sheet, so
 * the tap target is the row and not a small gram pill. Unknown grams read `Set grams`.
 */
export const PlateRows = ({ ingredients, onEdit, onAdd }: Props) => (
  <View style={styles.group}>
    <View style={styles.head}>
      <Txt role="heading" header style={styles.flex}>
        {RESULT.onPlate}
      </Txt>
      <Button variant="secondary" size="md" inline label={RESULT.add} accessibilityLabel="Add ingredient" onPress={onAdd} style={styles.add} />
    </View>
    {ingredients.length === 0 ? (
      <Card>
        <Txt role="body" ink="muted">
          {RESULT.noItems}
        </Txt>
      </Card>
    ) : null}
    {ingredients.map((i) => {
      const Icon = iconFor(i.name);
      const grams = i.grams !== null ? `${i.grams} g` : "Set grams";
      return (
        <ListRow
          key={i.id}
          leading={
            <View style={styles.icon}>
              <Icon size={20} color={tone.textMuted} />
            </View>
          }
          title={i.name}
          sub={`${Math.round(i.kcal)} kcal`}
          trailing={
            <Txt role="subhead" ink={i.grams !== null ? "strong" : "accent"} numberOfLines={1}>
              {grams}
            </Txt>
          }
          accessibilityLabel={`${i.name}, ${i.grams ?? "unknown"} grams. Adjust portion`}
          onPress={() => onEdit(i.id)}
        />
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  group: { gap: layout.gutter },
  head: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  flex: { minWidth: 0, flex: 1 },
  add: { alignSelf: "center" },
  icon: {
    width: layout.control,
    height: layout.control,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.thumb,
    backgroundColor: tone.cardRaised,
  },
});
