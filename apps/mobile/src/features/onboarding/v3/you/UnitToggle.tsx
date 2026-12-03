import { Pressable, StyleSheet, Text, View } from "react-native";

import { haptics } from "@/lib/haptics";
import { tone } from "@/theme/r5";
import { font, radius } from "@/theme/tokens";

type Props<U extends string> = {
  readonly units: readonly U[];
  readonly active: U;
  readonly onChange: (u: U) => void;
};

/** Stitch s05e/s05f unit toggle: 140 × 44 pill, the active segment is lime like every other switch (audit P-04). */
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
    height: 44,
    padding: 3,
    flexDirection: "row",
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: tone.hairline,
    backgroundColor: tone.card,
  },
  seg: { flex: 1, borderRadius: radius.full, alignItems: "center", justifyContent: "center" },
  on: { backgroundColor: tone.accent },
  label: { fontFamily: font.label, fontSize: 14, color: tone.textMuted },
  labelOn: { fontFamily: font.labelBold, color: tone.onAccent },
});
