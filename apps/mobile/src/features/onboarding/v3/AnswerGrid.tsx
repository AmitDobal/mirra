import type { LucideIcon } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { AnswerTile, type AnswerTileLayout } from "./AnswerTile";

export type AnswerItem<Id extends string> = {
  readonly id: Id;
  readonly label: string;
  readonly Icon?: LucideIcon;
};

type Props<Id extends string> = {
  readonly items: readonly AnswerItem<Id>[];
  readonly isSelected: (id: Id) => boolean;
  readonly onPick: (id: Id) => void;
  readonly multi?: boolean;
  /** `center` = icon over label tiles (Yes / No); default `tile`. */
  readonly layout?: Exclude<AnswerTileLayout, "wide">;
};

/** 2-column tile grid (16 pt gaps); an odd last item spans the row as a wide tile (s03c). */
export const AnswerGrid = <Id extends string>({ items, isSelected, onPick, multi, layout = "tile" }: Props<Id>) => {
  const rows: AnswerItem<Id>[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return (
    <View accessibilityRole={multi ? undefined : "radiogroup"} style={styles.grid}>
      {rows.map((row) => (
        <View key={row.map((r) => r.id).join("-")} style={styles.row}>
          {row.map((item) => (
            <View key={item.id} style={styles.cell}>
              <AnswerTile
                label={item.label}
                Icon={item.Icon}
                multi={multi}
                layout={row.length === 1 && layout === "tile" ? "wide" : layout}
                selected={isSelected(item.id)}
                onPress={() => onPick(item.id)}
              />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  grid: { gap: 16 },
  row: { flexDirection: "row", gap: 16 },
  cell: { flex: 1 },
});
