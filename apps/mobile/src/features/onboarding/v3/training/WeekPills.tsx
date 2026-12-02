import { StyleSheet, View } from "react-native";

import { color, radius } from "@/theme/tokens";

/** Seven 28×8 week pills, lime on training days (Stitch s08r). Decorative. */
export const WeekPills = ({ days }: { readonly days: readonly boolean[] }) => (
  <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.row}>
    {days.map((on, i) => (
      // Fixed 7-slot week: index is the identity.
      // eslint-disable-next-line react/no-array-index-key
      <View key={i} style={[styles.pill, on ? styles.on : null]} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 6 },
  pill: { width: 28, height: 8, borderRadius: radius.full, backgroundColor: color.surfaceContainerHighest },
  on: { backgroundColor: color.primaryFixed },
});
