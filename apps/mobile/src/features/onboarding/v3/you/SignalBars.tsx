import { StyleSheet, View } from "react-native";

import { color, radius } from "@/theme/tokens";

const HEIGHTS = [6, 11, 16, 21] as const;

/**
 * Stitch s04c signal-bar glyph: 4 bars (3 pt), the first `level` lit lime, the rest
 * outline-variant. On a selected (lime) disc the lit bars turn on-primary-fixed.
 */
export const SignalBars = ({ level, selected }: { readonly level: 1 | 2 | 3 | 4; readonly selected: boolean }) => (
  <View style={styles.row}>
    {HEIGHTS.map((h, i) => (
      <View
        key={h}
        style={[
          styles.bar,
          { height: h },
          i < level ? (selected ? styles.litOn : styles.lit) : selected ? styles.offOn : styles.off,
        ]}
      />
    ))}
  </View>
);

const styles = StyleSheet.create({
  row: { height: 44, flexDirection: "row", alignItems: "flex-end", gap: 3, paddingBottom: 10 },
  bar: { width: 3, borderRadius: radius.full },
  lit: { backgroundColor: color.primaryFixed },
  off: { backgroundColor: color.outlineVariant },
  litOn: { backgroundColor: color.onPrimaryFixed },
  offOn: { backgroundColor: color.onPrimaryFixed, opacity: 0.3 },
});
