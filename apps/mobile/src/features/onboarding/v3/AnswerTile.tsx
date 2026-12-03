import { Check, type LucideIcon } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { tone } from "@/theme/r5";
import { font, radius } from "@/theme/tokens";

import { PickPressable } from "./PickPressable";

export type AnswerTileLayout = "tile" | "wide" | "center";

type Props = {
  readonly label: string;
  readonly Icon?: LucideIcon;
  readonly selected: boolean;
  /** `checkbox` role for multi-pick, `radio` for single pick. */
  readonly multi?: boolean;
  /** `tile` 2-col 120 pt · `wide` full-width 88 pt row · `center` icon over label (Yes / No). */
  readonly layout?: AnswerTileLayout;
  readonly onPress: () => void;
};

/**
 * Stitch s03c answer tile: surface-low card, 24 pt radius; selected = surface-high + 2 pt lime
 * border, lime icon disc and a check badge. Haptics come from the caller (auto-advance).
 */
export const AnswerTile = ({ label, Icon, selected, multi = false, layout = "tile", onPress }: Props) => {
  const role = multi ? "checkbox" : "radio";
  const disc = Icon ? (
    <View style={[styles.disc, selected ? styles.discOn : null]}>
      <Icon size={24} color={selected ? tone.onAccent : tone.textMuted} />
    </View>
  ) : null;
  return (
    <PickPressable
      selected={selected}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={multi ? { checked: selected } : { selected, checked: selected }}
      onPress={onPress}
      style={[styles.base, layout === "wide" ? styles.wide : layout === "center" ? styles.center : styles.tile, selected ? styles.on : null]}
    >
      {layout === "tile" ? (
        <View style={styles.top}>
          {disc}
          {selected ? <Badge /> : null}
        </View>
      ) : (
        disc
      )}
      <Text style={[styles.label, layout === "wide" ? styles.labelWide : null]}>{label}</Text>
      {layout !== "tile" && selected ? (
        <View style={styles.badgeCorner}>
          <Badge />
        </View>
      ) : null}
    </PickPressable>
  );
};

const Badge = () => (
  <View style={styles.badge}>
    <Check size={13} color={tone.onAccent} strokeWidth={3} />
  </View>
);

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: tone.card,
    backgroundColor: tone.card,
    padding: 16,
  },
  tile: { height: 120, justifyContent: "space-between", alignItems: "flex-start" },
  wide: { height: 88, flexDirection: "row", alignItems: "center", gap: 16 },
  center: { height: 140, alignItems: "center", justifyContent: "center", gap: 12 },
  on: { borderColor: tone.accent, backgroundColor: tone.cardRaised },
  top: { width: "100%", flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  disc: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tone.cardRaised,
  },
  discOn: { backgroundColor: tone.accent },
  label: { fontFamily: font.headlineSemi, fontSize: 16, lineHeight: 22, color: tone.textBody },
  labelWide: { flex: 1 },
  badge: {
    width: 20,
    height: 20,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tone.accent,
  },
  badgeCorner: { position: "absolute", top: 14, right: 14 },
});
