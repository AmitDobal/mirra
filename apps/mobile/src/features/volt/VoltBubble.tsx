import { useEffect } from "react";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { color } from "@/theme/tokens";
import { sx } from "@/theme/sx";

import { VOLT_BUBBLE_INSET } from "./volt-layout";

/** Arch word rule: the bubble carries at most 15 words. */
export const VOLT_BUBBLE_MAX_WORDS = 15;

export const countWords = (text: string): number => text.trim().split(/\s+/).filter(Boolean).length;

type VoltBubbleProps = {
  readonly text: string;
  /** Start 12 pt right of the quiz-spot Volt (default true). */
  readonly inset?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
};

/**
 * Volt's speech bubble, Stitch s03c: surface-container-high, 20 pt radius, left tail,
 * headline-sm. Lives in the screen content (not the host) and is the screen's header,
 * so screen readers read the question first.
 */
export const VoltBubble = ({ text, inset = true, style, testID }: VoltBubbleProps) => {
  useEffect(() => {
    if (__DEV__ && countWords(text) > VOLT_BUBBLE_MAX_WORDS) {
      console.warn(`VoltBubble: "${text}" is over ${VOLT_BUBBLE_MAX_WORDS} words`);
    }
  }, [text]);

  return (
    <View style={[styles.row, inset ? { marginLeft: VOLT_BUBBLE_INSET } : null, style]}>
      <View style={styles.tail} />
      <View style={[sx("bg-surface-container-high"), styles.bubble]}>
        <Text
          testID={testID}
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
          style={sx("font-headline-sm text-headline-sm text-on-surface")}
        >
          {text}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexShrink: 1, marginRight: 20 },
  bubble: { borderRadius: 20, paddingHorizontal: 16, paddingVertical: 14 },
  tail: {
    position: "absolute",
    left: -7,
    top: 18,
    width: 0,
    height: 0,
    borderTopWidth: 6,
    borderBottomWidth: 6,
    borderRightWidth: 8,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    borderRightColor: color.surfaceContainerHigh,
  },
});
