import { ChevronLeft, X } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { goalCopy } from "@/content/goal";
import { layout, radii, tone } from "@/theme/r5";

type Props = {
  /** Omit when there is nothing to go back to: the row keeps its height, so the body never jumps. */
  readonly onBack?: () => void;
  /** Close (X) instead of back (chevron): modal-style screens such as the paywall. */
  readonly close?: boolean;
  readonly label?: string;
  /** One trailing control, 44 pt. */
  readonly trailing?: ReactNode;
};

/**
 * Header row for the onboarding screens with no progress bar (week reveal, timeline, auth,
 * paywall). Same 44 pt row and the same back button as `FlowHeader`, so the control sits at one
 * y from the first quiz step to the paywall.
 */
export const BackHeader = ({ onBack, close = false, label, trailing }: Props) => {
  const Icon = close ? X : ChevronLeft;
  return (
    <View style={styles.row}>
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label ?? goalCopy.screen.back}
          onPress={onBack}
          style={({ pressed }) => [styles.round, styles.button, pressed ? styles.pressed : null]}
        >
          <Icon size={22} color={tone.text} />
        </Pressable>
      ) : (
        <View style={styles.round} />
      )}
      {trailing}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { height: layout.tapMin, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  round: { width: layout.tapMin, height: layout.tapMin, alignItems: "center", justifyContent: "center" },
  button: { borderRadius: radii.pill, backgroundColor: tone.cardRaised },
  pressed: { opacity: 0.7 },
});
