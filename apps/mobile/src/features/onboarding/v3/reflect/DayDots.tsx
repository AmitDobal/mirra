import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { trainingCopy } from "@/content/onboarding-v3/training";
import { grid, radii, text, tone } from "@/theme/r5";
import { useReducedMotion } from "@/ui/motion";
import { DUR, ENTER, staggerTotal } from "@/ui/motion/motion-tokens";

const LETTERS = Object.values(trainingCopy.days.options);
const SIZE = 36;

/**
 * The week as seven day letters, lime on training days, so the echo reads as "these days"
 * (audit O-04: bare dots were not explained). The lime fills in left to right, 50 ms apart,
 * after the number has landed. Decorative: the line above carries the data.
 */
export const DayDots = ({ days }: { readonly days: readonly boolean[] }) => {
  const reduced = useReducedMotion();
  let nth = 0;
  return (
    <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.row}>
      {LETTERS.map((letter, i) => {
        const on = days[i] === true;
        const delay = staggerTotal(3) + (on ? nth++ : 0) * ENTER.staggerMs;
        return (
          // Fixed 7-slot week: index is the identity.
          // eslint-disable-next-line react/no-array-index-key
          <View key={i} style={styles.day}>
            {on ? (
              <Animated.View
                entering={reduced ? undefined : FadeIn.delay(delay).duration(DUR.quick)}
                style={styles.fill}
              />
            ) : null}
            <Text style={[text.buttonSm, { color: on ? tone.onAccent : tone.textMuted }]}>{letter}</Text>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: grid.x2 },
  day: {
    width: SIZE,
    height: SIZE,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  fill: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: tone.accent },
});
