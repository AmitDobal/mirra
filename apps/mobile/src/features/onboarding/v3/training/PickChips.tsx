import { Check, type LucideIcon } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { haptics } from "@/lib/haptics";
import { color, font, radius, space } from "@/theme/tokens";

export type PickChipItem<Id extends string> = {
  readonly id: Id;
  readonly label: string;
  readonly Icon?: LucideIcon;
};

type ChipProps = {
  readonly label: string;
  readonly Icon?: LucideIcon;
  readonly selected: boolean;
  /** Check glyph on pick (s09g avoid); icon chips show the icon instead (s09d). */
  readonly check?: boolean;
  /** `radio` for the baseline lift switch, `checkbox` for multi-pick. */
  readonly role?: "radio" | "checkbox";
  /** Equal-width chips in one row (s06i lift chips). */
  readonly fill?: boolean;
  readonly height?: number;
  readonly onPress: () => void;
};

/**
 * Stitch s09d / s09g / s06i pill: surface-low with a surface-high hairline, lime fill and
 * dark ink when picked. `select()` haptic on every tap.
 */
export const PickChip = ({
  label,
  Icon,
  selected,
  check = false,
  role = "checkbox",
  fill = false,
  height = 44,
  onPress,
}: ChipProps) => {
  const ink = selected ? color.onPrimaryFixed : color.onSurface;
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ checked: selected, selected }}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      style={({ pressed }) => [
        styles.chip,
        { height },
        fill ? styles.fill : null,
        selected ? styles.on : null,
        pressed ? styles.pressed : null,
      ]}
    >
      {Icon ? <Icon size={16} color={ink} strokeWidth={2} /> : null}
      {check && selected && !Icon ? <Check size={16} color={ink} strokeWidth={3} /> : null}
      <Text numberOfLines={1} style={[styles.label, { color: ink }, selected ? styles.labelOn : null]}>
        {label}
      </Text>
    </Pressable>
  );
};

type GroupProps<Id extends string> = {
  readonly items: readonly PickChipItem<Id>[];
  readonly isSelected: (id: Id) => boolean;
  readonly onToggle: (id: Id) => void;
  readonly check?: boolean;
  readonly height?: number;
};

/** Wrapping multi-pick chip group (8 pt gaps). */
export const PickChips = <Id extends string>({ items, isSelected, onToggle, check, height }: GroupProps<Id>) => (
  <View style={styles.wrap}>
    {items.map((item) => (
      <PickChip
        key={item.id}
        label={item.label}
        Icon={item.Icon}
        check={check}
        height={height}
        selected={isSelected(item.id)}
        onPress={() => onToggle(item.id)}
      />
    ))}
  </View>
);

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  fill: { flex: 1, paddingHorizontal: space.xs },
  on: { borderColor: color.primaryFixed, backgroundColor: color.primaryFixed },
  pressed: { transform: [{ scale: 0.95 }] },
  label: { fontFamily: font.label, fontSize: 13, lineHeight: 17, letterSpacing: 0.2 },
  labelOn: { fontFamily: font.labelBold },
});
