import { StyleSheet, View } from "react-native";

import { grid, radii, tone } from "@/theme/r5";
import { Txt } from "@/ui/kit";

export type MacroCell = { readonly label: string; readonly value: string };

/** Four small number cells in one row (kcal / protein / carbs / fat) for the meal sheets. */
export const MacroCells = ({ cells }: { readonly cells: readonly MacroCell[] }) => (
  <View style={styles.row}>
    {cells.map((c) => (
      <View key={c.label} accessible accessibilityLabel={`${c.label}: ${c.value}`} style={styles.cell}>
        <Txt role="subhead" numberOfLines={1} fit>
          {c.value}
        </Txt>
        <Txt role="label" numberOfLines={1}>
          {c.label}
        </Txt>
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: grid.x2 },
  cell: {
    minWidth: 0,
    flex: 1,
    alignItems: "center",
    gap: grid.x1,
    borderRadius: radii.thumb,
    paddingVertical: grid.x3,
    paddingHorizontal: grid.x1,
    backgroundColor: tone.cardRaised,
  },
});
