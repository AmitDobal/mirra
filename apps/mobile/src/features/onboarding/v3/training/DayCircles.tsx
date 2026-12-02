import { Pressable, StyleSheet, Text, View } from "react-native";

import { haptics } from "@/lib/haptics";
import { color, font, radius, type } from "@/theme/tokens";

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

type Props = {
  readonly letters: readonly string[];
  readonly days: readonly boolean[];
  readonly countLabel: string | null;
  readonly onToggle: (index: number) => void;
};

/** S08c: seven 44 pt day circles (lime when on) + the "4 days" count pill under them. */
export const DayCircles = ({ letters, days, countLabel, onToggle }: Props) => (
  <View style={styles.root}>
    <View style={styles.row}>
      {letters.map((letter, i) => {
        const on = days[i] === true;
        return (
          <Pressable
            key={DAY_NAMES[i]}
            accessibilityRole="checkbox"
            accessibilityLabel={DAY_NAMES[i]}
            accessibilityState={{ checked: on }}
            hitSlop={4}
            onPress={() => {
              haptics.select();
              onToggle(i);
            }}
            style={({ pressed }) => [styles.day, on ? styles.dayOn : null, pressed ? styles.pressed : null]}
          >
            <Text style={[styles.letter, on ? styles.letterOn : null]}>{letter}</Text>
          </Pressable>
        );
      })}
    </View>
    {countLabel ? (
      <View accessibilityLiveRegion="polite" style={styles.pill}>
        <Text style={styles.pillText}>{countLabel}</Text>
      </View>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  root: { marginTop: 28, alignItems: "center" },
  row: { width: "100%", flexDirection: "row", justifyContent: "space-between" },
  day: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  dayOn: { borderColor: color.primaryFixed, backgroundColor: color.primaryFixed },
  pressed: { transform: [{ scale: 0.92 }] },
  letter: {
    fontFamily: font.label,
    fontSize: type.labelLg.size,
    lineHeight: type.labelLg.line,
    color: color.onSurfaceVariant,
  },
  letterOn: { color: color.onPrimaryFixed },
  pill: {
    marginTop: 24,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: color.surfaceContainerHigh,
  },
  pillText: {
    fontFamily: font.headlineSemi,
    fontSize: type.headlineSm.size,
    lineHeight: type.headlineSm.line,
    color: color.onSurface,
  },
});
