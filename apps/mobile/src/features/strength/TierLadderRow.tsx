import { StyleSheet, Text, View } from "react-native";

import { TIER_LABEL, TierBadge } from "@/features/strength-ui";
import { color, font, radius, space } from "@/theme/tokens";

import type { LadderRow } from "./strength-view";

/** s60 row height + gap; the track segment spans centre to centre. */
export const ROW_H = 60;
export const ROW_GAP = 2;
const BADGE = 48;
/** Track x: row padding 8 + half the badge − half the 2 pt line. */
const TRACK_X = space.sm + BADGE / 2 - 1;

type Props = {
  readonly row: LadderRow;
  /** Draw the segment down to the next row (or the tail under the last row). */
  readonly segment: "next" | "tail" | "none";
};

/** s60 track row: 48 pt badge on the track + tier name. Above you = dimmed; your row = lime card + You pill. */
export const TierLadderRow = ({ row, segment }: Props) => {
  const current = row.state === "current";
  return (
    <View style={styles.wrap}>
      {segment !== "none" ? (
        <View
          pointerEvents="none"
          style={[
            styles.segment,
            { height: segment === "tail" ? BADGE : ROW_H + ROW_GAP },
            { backgroundColor: row.lime ? color.primaryFixed : color.surfaceContainerHighest },
          ]}
        />
      ) : null}
      <View
        style={[styles.row, current && styles.current, row.state === "ahead" && styles.ahead]}
        accessible
        accessibilityLabel={row.pill ? `${TIER_LABEL[row.tier]}, ${row.pill}` : TIER_LABEL[row.tier]}
      >
        <View style={styles.left}>
          <TierBadge tier={row.tier} size="md" pt={BADGE} pips="none" />
          <Text style={[styles.name, current && styles.nameCurrent]}>{TIER_LABEL[row.tier]}</Text>
        </View>
        {row.pill ? (
          <View style={styles.pill}>
            <Text style={styles.pillText}>{row.pill}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { height: ROW_H, justifyContent: "center" },
  segment: { position: "absolute", left: TRACK_X, top: ROW_H / 2, width: 2 },
  row: {
    height: ROW_H,
    paddingHorizontal: space.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  ahead: { opacity: 0.45 },
  current: {
    height: 64,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: color.primaryFixed,
    backgroundColor: color.surfaceContainerHigh,
  },
  left: { flexDirection: "row", alignItems: "center", gap: space.md },
  name: { fontFamily: font.headlineSemi, fontSize: 17, lineHeight: 22, letterSpacing: 0.3, color: color.onSurface },
  nameCurrent: { fontFamily: font.headline, fontSize: 18 },
  pill: {
    marginRight: space.sm,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: color.primaryFixed,
  },
  pillText: { fontFamily: font.headline, fontSize: 13, lineHeight: 16, color: color.onPrimaryFixed },
});
