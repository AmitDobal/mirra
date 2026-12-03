import { Check, type LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { grid, layout, radii, tone } from "@/theme/r5";
import { Txt } from "@/ui/kit";

import { PickPressable } from "./PickPressable";

type Props = {
  readonly label: string;
  readonly Icon?: LucideIcon;
  /** Custom leading glyph (e.g. signal bars) when no lucide icon fits. */
  readonly glyph?: ReactNode;
  readonly selected: boolean;
  readonly onPress: () => void;
};

/**
 * Single-pick row (r5 `ListRow` proportions): 64 pt, 44 pt icon disc, one-line label. Picked =
 * raised fill, lime ring, lime disc and a check. The ring is drawn inside the row, so the
 * label never shifts when it appears.
 */
export const AnswerRow = ({ label, Icon, glyph, selected, onPress }: Props) => (
  <PickPressable
    selected={selected}
    accessibilityRole="radio"
    accessibilityLabel={label}
    accessibilityState={{ selected, checked: selected }}
    onPress={onPress}
    style={[styles.row, selected ? styles.on : null]}
  >
    <View style={[styles.disc, selected ? styles.discOn : null]}>
      {Icon ? <Icon size={22} color={selected ? tone.onAccent : tone.textMuted} /> : glyph}
    </View>
    <Txt role="subhead" numberOfLines={1} style={styles.label}>
      {label}
    </Txt>
    {selected ? (
      <View style={styles.badge}>
        <Check size={14} color={tone.onAccent} strokeWidth={3} />
      </View>
    ) : null}
  </PickPressable>
);

const styles = StyleSheet.create({
  row: {
    height: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: grid.x3,
    paddingHorizontal: grid.x3,
    borderRadius: radii.tile,
    borderWidth: 2,
    borderColor: tone.card,
    backgroundColor: tone.card,
  },
  on: { borderColor: tone.accent, backgroundColor: tone.cardRaised },
  disc: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  discOn: { backgroundColor: tone.accent },
  label: { minWidth: 0, flex: 1 },
  badge: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.accent,
  },
});
