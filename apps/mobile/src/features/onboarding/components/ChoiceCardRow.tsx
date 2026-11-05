import { Check, type LucideIcon } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { haptics } from "@/lib/haptics";
import { color, font, radius, space, type } from "@/theme/tokens";

type ChoiceCardRowProps = {
  readonly label: string;
  readonly hint: string;
  readonly Icon: LucideIcon;
  readonly selected: boolean;
  readonly onPress: () => void;
  /** S03b tints the selected icon circle lime; S06d keeps it neutral. */
  readonly tintSelectedIcon?: boolean;
};

/**
 * Stitch S03b / S06d option row: 64 pt, radius 24, 1 pt card hairline when idle, lime 4 pt
 * edge bar + filled check when selected. `select()` haptic and 0.98 press scale.
 */
export const ChoiceCardRow = ({
  label,
  hint,
  Icon,
  selected,
  onPress,
  tintSelectedIcon = false,
}: ChoiceCardRowProps) => {
  const tinted = selected && tintSelectedIcon;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${label}. ${hint}`}
      accessibilityState={{ checked: selected }}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      style={({ pressed }) => [
        styles.row,
        selected ? styles.rowOn : styles.rowOff,
        pressed ? styles.pressed : null,
      ]}
    >
      {selected ? <View style={styles.bar} /> : null}
      <View
        style={[
          styles.iconWrap,
          selected ? styles.iconWrapOn : null,
          tinted ? styles.iconWrapTint : null,
        ]}
      >
        <Icon size={18} color={tinted ? color.primaryContainer : color.onSurfaceVariant} />
      </View>
      <View style={styles.text}>
        <Text numberOfLines={1} style={styles.label}>
          {label}
        </Text>
        <Text numberOfLines={1} style={styles.hint}>
          {hint}
        </Text>
      </View>
      {selected ? (
        <View style={styles.checkOn}>
          <Check size={14} color={color.onPrimaryFixed} strokeWidth={3} />
        </View>
      ) : (
        <View style={styles.checkOff} />
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    height: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: "hidden",
  },
  rowOff: { backgroundColor: color.surfaceContainerLow, borderColor: color.surfaceContainerHigh },
  rowOn: { backgroundColor: color.surfaceContainerHigh, borderColor: color.surfaceContainerHigh },
  pressed: { transform: [{ scale: 0.98 }] },
  bar: { position: "absolute", left: 0, top: 0, bottom: 0, width: 4, backgroundColor: color.primaryContainer },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHigh,
  },
  iconWrapOn: { marginLeft: space.xs, backgroundColor: color.surfaceContainerHighest },
  // Stitch: primary-container at 20 % ≈ on-primary-fixed-variant over the row fill.
  iconWrapTint: { backgroundColor: color.onPrimaryFixedVariant },
  text: { flex: 1, minWidth: 0 },
  label: { fontFamily: font.bodySemi, fontSize: 15, lineHeight: 19, color: color.onSurface },
  hint: {
    marginTop: 2,
    fontFamily: font.body,
    fontSize: type.bodySm.size,
    lineHeight: type.bodySm.line,
    color: color.onSurfaceVariant,
  },
  checkOn: {
    width: 22,
    height: 22,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.primaryContainer,
  },
  checkOff: {
    width: 22,
    height: 22,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: color.surfaceContainerHighest,
  },
});
