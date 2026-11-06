import { Pressable, StyleSheet, Text, View } from "react-native";

import { haptics } from "@/lib/haptics";
import { color, font, radius } from "@/theme/tokens";

type Props<U extends string> = {
  readonly units: readonly U[];
  readonly active: U;
  readonly onChange: (u: U) => void;
};

/** Stitch s05e/s05f unit toggle: 140×40 surface-low pill, active segment on-surface fill. */
export const UnitToggle = <U extends string>({ units, active, onChange }: Props<U>) => (
  <View accessibilityRole="radiogroup" style={styles.root}>
    {units.map((u) => {
      const on = u === active;
      return (
        <Pressable
          key={u}
          accessibilityRole="radio"
          accessibilityLabel={u}
          accessibilityState={{ selected: on, checked: on }}
          onPress={() => {
            if (on) return;
            haptics.select();
            onChange(u);
          }}
          style={[styles.seg, on ? styles.on : null]}
        >
          <Text style={[styles.label, on ? styles.labelOn : null]}>{u}</Text>
        </Pressable>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  root: {
    width: 140,
    height: 40,
    padding: 3,
    flexDirection: "row",
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  seg: { flex: 1, borderRadius: radius.full, alignItems: "center", justifyContent: "center" },
  on: { backgroundColor: color.onSurface },
  label: { fontFamily: font.label, fontSize: 14, color: color.onSurfaceVariant },
  labelOn: { fontFamily: font.labelBold, color: color.surface },
});
