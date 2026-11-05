import { StyleSheet, View } from "react-native";

import { color, radius } from "@/theme/tokens";

/** Seven day dots, lime on training days (Stitch s05r echo). Decorative. */
export const DayDots = ({ days }: { readonly days: readonly boolean[] }) => (
  <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.row}>
    {days.map((on, i) => (
      // Fixed 7-slot week: index is the identity.
      // eslint-disable-next-line react/no-array-index-key
      <View key={i} style={[styles.dot, on ? styles.on : null]} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10 },
  dot: { width: 10, height: 10, borderRadius: radius.full, backgroundColor: color.surfaceContainerHighest },
  on: { backgroundColor: color.primaryFixed },
});
