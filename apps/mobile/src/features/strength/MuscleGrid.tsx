import type { MuscleGroupId } from "@mirra/contracts";
import { StyleSheet, View } from "react-native";

import { TierBadge } from "@/features/strength-ui";
import { grid } from "@/theme/r5";
import { Card, Txt } from "@/ui/kit";

import type { GroupRow } from "./strength-view";

type Props = {
  readonly rows: readonly GroupRow[];
  readonly onPressGroup: (id: MuscleGroupId) => void;
};

const pairs = (rows: readonly GroupRow[]): GroupRow[][] => {
  const out: GroupRow[][] = [];
  for (let i = 0; i < rows.length; i += 2) out.push(rows.slice(i, i + 2));
  return out;
};

/**
 * Muscle group tiles, two per row with equal widths (flex, not a percent guess). Hexagon,
 * group name, tier label. No tier = `Log a lift`, never a dash (audit P-04).
 */
export const MuscleGrid = ({ rows, onPressGroup }: Props) => (
  <View style={styles.grid}>
    {pairs(rows).map((pair) => (
      <View key={pair[0]?.id} style={styles.row}>
        {pair.map((row) => (
          <Card key={row.id} onPress={() => onPressGroup(row.id)} accessibilityLabel={row.a11y} style={styles.cell}>
            <View style={styles.tile}>
              <TierBadge tier={row.place?.tier ?? null} division={row.place?.division ?? null} size="md" pips="none" />
              <View style={styles.copy}>
                <Txt role="subhead" numberOfLines={1}>
                  {row.name}
                </Txt>
                <Txt role="bodySm" ink={row.place ? "accent" : "muted"} numberOfLines={1}>
                  {row.label}
                </Txt>
              </View>
            </View>
          </Card>
        ))}
        {pair.length === 1 ? <View style={styles.cell} /> : null}
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  grid: { gap: grid.x2 },
  row: { flexDirection: "row", gap: grid.x2 },
  cell: { flex: 1 },
  tile: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  copy: { minWidth: 0, flex: 1 },
});
