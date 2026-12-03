import { StyleSheet, Text, View } from "react-native";

import { haptics } from "@/lib/haptics";
import { tone } from "@/theme/r5";
import { font, radius, type } from "@/theme/tokens";

import { PickPressable } from "../PickPressable";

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
          <PickPressable
            selected={on}
            key={DAY_NAMES[i]}
            accessibilityRole="checkbox"
            accessibilityLabel={DAY_NAMES[i]}
            accessibilityState={{ checked: on }}
            onPress={() => {
              haptics.select();
              onToggle(i);
            }}
            style={[styles.day, on ? styles.dayOn : null]}
          >
            <Text style={[styles.letter, on ? styles.letterOn : null]}>{letter}</Text>
          </PickPressable>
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
    borderColor: tone.hairline,
    backgroundColor: tone.card,
  },
  dayOn: { borderColor: tone.accent, backgroundColor: tone.accent },
  letter: {
    fontFamily: font.label,
    fontSize: type.labelLg.size,
    lineHeight: type.labelLg.line,
    color: tone.textMuted,
  },
  letterOn: { color: tone.onAccent },
  pill: {
    marginTop: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: tone.cardRaised,
  },
  pillText: {
    fontFamily: font.headlineSemi,
    fontSize: type.headlineSm.size,
    lineHeight: type.headlineSm.line,
    color: tone.textBody,
  },
});
