import { Check, type LucideIcon } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { color, font, radius } from "@/theme/tokens";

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
      <Icon size={24} color={selected ? color.onPrimaryFixed : color.onSurfaceVariant} />
    </View>
  ) : null;
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={multi ? { checked: selected } : { selected, checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        layout === "wide" ? styles.wide : layout === "center" ? styles.center : styles.tile,
        selected ? styles.on : null,
        pressed ? styles.pressed : null,
      ]}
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
    </Pressable>
  );
};

const Badge = () => (
  <View style={styles.badge}>
    <Check size={13} color={color.onPrimaryFixed} strokeWidth={3} />
  </View>
);

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
    padding: 16,
  },
  tile: { height: 120, justifyContent: "space-between", alignItems: "flex-start" },
  wide: { height: 88, flexDirection: "row", alignItems: "center", gap: 16 },
  center: { height: 140, alignItems: "center", justifyContent: "center", gap: 14 },
  on: { borderWidth: 2, borderColor: color.primaryFixed, backgroundColor: color.surfaceContainerHigh },
  pressed: { transform: [{ scale: 0.95 }] },
  top: { width: "100%", flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  disc: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHigh,
  },
  discOn: { backgroundColor: color.primaryFixed },
  label: { fontFamily: font.headlineSemi, fontSize: 16, lineHeight: 22, color: color.onSurface },
  labelWide: { flex: 1 },
  badge: {
    width: 20,
    height: 20,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.primaryFixed,
  },
  badgeCorner: { position: "absolute", top: 14, right: 14 },
});
