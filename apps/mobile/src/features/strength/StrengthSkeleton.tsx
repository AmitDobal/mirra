import { StyleSheet, View } from "react-native";

import { color, radius, space } from "@/theme/tokens";

/** s58 loading shell: overall card, toggle, figure stage and the 2×3 tile grid. */
export const StrengthSkeleton = () => (
  <View style={styles.root} accessibilityLabel="Loading strength tiers" accessible>
    <View style={styles.card} />
    <View style={styles.toggle} />
    <View style={styles.figure} />
    <View style={styles.grid}>
      {Array.from({ length: 6 }, (_, i) => (
        <View key={i} style={styles.tile} />
      ))}
    </View>
  </View>
);

const block = {
  borderWidth: 1,
  borderColor: color.surfaceContainerHigh,
  backgroundColor: color.surfaceContainerLow,
} as const;

const styles = StyleSheet.create({
  root: { paddingHorizontal: space.margin, paddingTop: space.sm, gap: space.md },
  card: { ...block, height: 96, borderRadius: radius.md },
  toggle: { ...block, height: space.touch, borderRadius: radius.full },
  figure: { height: 320, marginHorizontal: 80, borderRadius: radius.lg, backgroundColor: color.surfaceContainerLow },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 },
  tile: { ...block, width: "48.4%", height: 66, borderRadius: radius.md },
});
