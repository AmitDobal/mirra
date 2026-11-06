import { StyleSheet, View } from "react-native";

import { color } from "@/theme/tokens";

type Props = {
  readonly total: number;
  /** Pips filled lime (done). */
  readonly done: number;
  readonly size?: number;
};

/** Row of small dots (water glasses, scan steps, exercise n/N). */
export const StepPips = ({ total, done, size = 8 }: Props) => (
  <View style={styles.row} accessibilityLabel={`${done} of ${total}`}>
    {Array.from({ length: Math.max(0, total) }, (_, i) => (
      <View
        key={i}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: i < done ? color.primaryFixed : color.surfaceContainerHighest,
        }}
      />
    ))}
  </View>
);

const styles = StyleSheet.create({ row: { flexDirection: "row", flexWrap: "wrap", gap: 4 } });
