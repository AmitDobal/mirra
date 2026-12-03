import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { haptics } from "@/lib/haptics";
import { grid, layout, radii, text, tone } from "@/theme/r5";
import { useSelectSpring } from "@/ui/motion/micro";

type ChoiceProps = {
  readonly label: string;
  readonly selected?: boolean;
  readonly onPress: () => void;
  readonly icon?: ReactNode;
  readonly disabled?: boolean;
  readonly accessibilityLabel?: string;
};

/**
 * Choice chip (spec r5-revamp §4.5): 44 pt pill the user taps to pick. Selected = lime
 * fill + dark label. Springs once when it becomes selected.
 */
export const Chip = ({ label, selected = false, onPress, icon, disabled = false, accessibilityLabel }: ChoiceProps) => {
  const spring = useSelectSpring(selected);
  return (
    <Animated.View style={spring}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ selected, disabled }}
        disabled={disabled}
        onPress={() => {
          haptics.select();
          onPress();
        }}
        style={[styles.choice, selected ? styles.on : styles.off, disabled ? styles.disabled : null]}
      >
        {icon ? <View>{icon}</View> : null}
        <Text numberOfLines={1} style={[text.buttonSm, styles.shrink, { color: selected ? tone.onAccent : tone.textBody }]}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
};

export type TagTone = "neutral" | "lime" | "lilac" | "ink";

type TagProps = {
  readonly label: string;
  readonly tone?: TagTone;
  readonly icon?: ReactNode;
};

const TAG: Record<TagTone, { readonly bg: string; readonly fg: string }> = {
  neutral: { bg: tone.cardRaised, fg: tone.textBody },
  lime: { bg: tone.accent, fg: tone.onAccent },
  lilac: { bg: tone.accent2, fg: tone.onAccent2 },
  /** Dark tag on a lime or lilac card. */
  ink: { bg: tone.onAccent, fg: tone.accent },
};

/**
 * Status tag (not tappable): 28 pt pill, caps label. Padding is on the pill and the pill
 * never shrinks, so the label cannot touch or cross the pill edge (audit A-01).
 */
export const Tag = ({ label, tone: t = "neutral", icon }: TagProps) => (
  <View style={[styles.tag, { backgroundColor: TAG[t].bg }]}>
    {icon ? <View>{icon}</View> : null}
    <Text numberOfLines={1} style={[text.label, { color: TAG[t].fg }]}>
      {label}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  choice: {
    minHeight: layout.tapMin,
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: grid.x2,
    borderRadius: radii.pill,
    paddingHorizontal: grid.x4,
  },
  on: { backgroundColor: tone.accent },
  off: { backgroundColor: tone.cardRaised },
  disabled: { opacity: 0.4 },
  shrink: { flexShrink: 1 },
  tag: {
    alignSelf: "flex-start",
    flexShrink: 0,
    height: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: grid.x1,
    borderRadius: radii.pill,
    paddingHorizontal: grid.x3,
  },
});
