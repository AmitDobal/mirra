import { Check, type LucideIcon } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { color, font, radius } from "@/theme/tokens";

type Props = {
  readonly label: string;
  readonly Icon?: LucideIcon;
  /** Custom leading glyph (e.g. signal bars) when no lucide icon fits. */
  readonly glyph?: React.ReactNode;
  readonly selected: boolean;
  readonly onPress: () => void;
};

/** Stitch s05c / s04c single-pick row: 72 pt, 24 pt radius, icon disc + label, lime border on pick. */
export const AnswerRow = ({ label, Icon, glyph, selected, onPress }: Props) => (
  <Pressable
    accessibilityRole="radio"
    accessibilityLabel={label}
    accessibilityState={{ selected, checked: selected }}
    onPress={onPress}
    style={({ pressed }) => [styles.row, selected ? styles.on : null, pressed ? styles.pressed : null]}
  >
    <View style={[styles.disc, selected ? styles.discOn : null]}>
      {Icon ? <Icon size={22} color={selected ? color.onPrimaryFixed : color.onSurfaceVariant} /> : glyph}
    </View>
    <Text style={styles.label}>{label}</Text>
    {selected ? (
      <View style={styles.badge}>
        <Check size={13} color={color.onPrimaryFixed} strokeWidth={3} />
      </View>
    ) : null}
  </Pressable>
);

const styles = StyleSheet.create({
  row: {
    height: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  on: { borderWidth: 2, borderColor: color.primaryFixed, backgroundColor: color.surfaceContainerHigh },
  pressed: { transform: [{ scale: 0.98 }] },
  disc: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHigh,
  },
  discOn: { backgroundColor: color.primaryFixed },
  label: { flex: 1, fontFamily: font.headlineSemi, fontSize: 16, lineHeight: 22, color: color.onSurface },
  badge: {
    width: 20,
    height: 20,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.primaryFixed,
  },
});
