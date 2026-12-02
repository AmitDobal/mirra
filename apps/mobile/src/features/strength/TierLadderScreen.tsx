import { ChevronRight } from "lucide-react-native";
import { Fragment, useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { strengthCopy } from "@/content/strength";
import { TierBadge } from "@/features/strength-ui";
import { color, font, radius, space } from "@/theme/tokens";
import { ScreenScroll } from "@/ui/ScreenScroll";
import { InfoButton } from "@/ui/visual";

import { useStrength } from "./strength-store";
import { StrengthTopBar } from "./StrengthTopBar";
import { DIVISION_LEGEND, ladderRows } from "./strength-view";
import { ROW_GAP, TierLadderRow } from "./TierLadderRow";

/** Three 5 pt pips, `lit` of them bright (s60 legend). */
const Pips = ({ lit }: { readonly lit: number }) => (
  <View style={styles.pips}>
    {[0, 1, 2].map((i) => (
      <View key={i} style={[styles.pip, { backgroundColor: i < lit ? color.onSurface : color.surfaceContainerHighest }]} />
    ))}
  </View>
);

/** s60 division legend drawn with badges: III → II → I. */
const DivisionLegend = () => (
  <View style={styles.legend}>
    {DIVISION_LEGEND.map((d, i) => (
      <Fragment key={d.division}>
        {i > 0 ? <ChevronRight size={16} color={color.outline} style={styles.chevron} /> : null}
        <View style={styles.legendItem} accessible accessibilityLabel={`Division ${d.division}`}>
          <TierBadge tier="gold" size="md" pips="none" />
          <Pips lit={d.lit} />
          <Text style={styles.numeral}>{d.division}</Text>
        </View>
      </Fragment>
    ))}
  </View>
);

/** s60 Tier ladder: one line + `(i)`, division legend, Legendary → Iron track with a `You` row. */
export const TierLadderScreen = () => {
  const insets = useSafeAreaInsets();
  const { data, refresh } = useStrength();
  const [refreshing, setRefreshing] = useState(false);
  const rows = ladderRows(data?.overall ?? null);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StrengthTopBar title={strengthCopy.ladderHeader} />
      <ScreenScroll refreshing={refreshing} onRefresh={onRefresh} dockPad={false} insetTop={false} style={styles.root}>
        <View style={styles.lineRow}>
          <Text style={styles.line}>{strengthCopy.ladderLine}</Text>
          <InfoButton text={strengthCopy.ladderInfo} accessibilityLabel="Tier rules" />
        </View>
        <DivisionLegend />
        <View style={styles.track}>
          {rows.map((row, i) => (
            <TierLadderRow
              key={row.tier}
              row={row}
              segment={i < rows.length - 1 ? "next" : row.lime ? "tail" : "none"}
            />
          ))}
        </View>
      </ScreenScroll>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.background },
  lineRow: { marginTop: -space.md, flexDirection: "row", alignItems: "center", gap: space.sm },
  line: { flexShrink: 1, fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.onSurfaceVariant },
  legend: {
    marginTop: 14,
    height: 88,
    paddingHorizontal: space.md,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  legendItem: { flex: 1, alignItems: "center" },
  chevron: { marginTop: -12 },
  pips: { marginTop: space.xs, flexDirection: "row", gap: 6 },
  pip: { width: 5, height: 5, borderRadius: 3 },
  numeral: { marginTop: 2, fontFamily: font.headlineSemi, fontSize: 12, lineHeight: 16, color: color.onSurface },
  track: { marginTop: 14, gap: ROW_GAP, paddingBottom: space.lg },
});
