import type { MuscleGroupId } from "@mirra/contracts";
import { StyleSheet, Text, View } from "react-native";

import { TierBadge, tierColor } from "@/features/strength-ui";
import { color, font, radius, type } from "@/theme/tokens";
import { PressCard } from "@/ui/visual";

import type { GroupRow } from "./strength-view";

type Props = {
  readonly rows: readonly GroupRow[];
  readonly onPressGroup: (id: MuscleGroupId) => void;
};

/** s58 2×3 badge grid (replaces the S34 list): md hexagon, group name, tier label in tier colour. */
export const MuscleGrid = ({ rows, onPressGroup }: Props) => (
  <View style={styles.grid}>
    {rows.map((row) => (
      <View key={row.id} style={styles.cell}>
        <PressCard accessibilityLabel={row.a11y} onPress={() => onPressGroup(row.id)} style={styles.tile}>
          <TierBadge tier={row.place?.tier ?? null} division={row.place?.division ?? null} size="md" pips="none" />
          <View style={styles.text}>
            <Text style={styles.name} numberOfLines={1}>
              {row.name}
            </Text>
            <Text
              style={[styles.label, { color: row.place ? tierColor(row.place.tier) : color.onSurfaceVariant }]}
              numberOfLines={1}
            >
              {row.label}
            </Text>
          </View>
        </PressCard>
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 },
  /** Two columns with a 12 pt gutter. */
  cell: { width: "48.4%" },
  tile: {
    padding: 12,
    gap: 12,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  text: { flex: 1, minWidth: 0 },
  name: { fontFamily: font.headlineSemi, fontSize: 15, lineHeight: 19, color: color.onSurface },
  label: {
    marginTop: 2,
    fontFamily: font.headline,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: type.labelLg.tracking,
  },
});
