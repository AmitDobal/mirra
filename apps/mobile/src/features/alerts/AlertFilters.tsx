import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { ALERTS } from "@/content/alerts";
import { color, font, radius, space, type } from "@/theme/tokens";
import { useSelectSpring } from "@/ui/motion/micro";

import { FILTER_CHIPS } from "./alert-meta";
import type { AlertFilter } from "./alert-model";

type ChipProps = {
  readonly chip: (typeof FILTER_CHIPS)[number];
  readonly active: boolean;
  readonly onPress: () => void;
};

const Chip = ({ chip, active, onPress }: ChipProps) => {
  const spring = useSelectSpring(active);
  const fg = active ? color.onPrimaryFixed : color.onSurface;
  return (
    <Animated.View style={spring}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={ALERTS.filterA11y(chip.label)}
        accessibilityState={{ selected: active }}
        onPress={onPress}
        style={[styles.chip, active ? styles.on : styles.off]}
      >
        {chip.dot ? <View style={[styles.dot, active && styles.dotOn]} /> : null}
        {chip.Icon ? <chip.Icon size={14} color={fg} /> : null}
        <Text style={[styles.label, { color: fg }]}>{chip.label}</Text>
      </Pressable>
    </Animated.View>
  );
};

type Props = {
  readonly value: AlertFilter;
  readonly onChange: (f: AlertFilter) => void;
};

/** s69 filter row: horizontal scroll, lime = selected, selection spring on change. */
export const AlertFilters = ({ value, onChange }: Props) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    style={styles.scroll}
    contentContainerStyle={styles.row}
  >
    {FILTER_CHIPS.map((chip) => (
      <Chip key={chip.id} chip={chip} active={chip.id === value} onPress={() => onChange(chip.id)} />
    ))}
  </ScrollView>
);

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, marginHorizontal: -space.margin },
  row: { gap: space.sm, paddingVertical: 2, paddingHorizontal: space.margin },
  chip: {
    height: 32,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  on: { backgroundColor: color.primaryFixed, borderColor: color.primaryFixed, paddingHorizontal: 14 },
  off: { backgroundColor: color.surfaceContainerLow, borderColor: color.surfaceContainerHigh },
  dot: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: color.primaryFixed },
  dotOn: { backgroundColor: color.onPrimaryFixed },
  label: { fontFamily: font.label, fontSize: type.labelMd.size, lineHeight: type.labelMd.line },
});
