import { useIsFocused } from "expo-router";
import { X } from "lucide-react-native";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { VOLT_BUBBLE_GAP, VOLT_QUIZ_LEFT, VOLT_SIZES, Volt, VoltBubble, type VoltState } from "@/features/volt";
import { voltBodyFrame } from "@/features/volt/volt-geometry";
import { color, font, radius, space, type } from "@/theme/tokens";
import { PressCard } from "@/ui/visual";

const md = voltBodyFrame(VOLT_SIZES.md);
/** Body + 6 pt gap + 6 pt shadow (Stitch quiz-spot Volt column, same as onboarding s14c). */
const ROW_H = md.height + 12;

/** Top-right 40 pt round X (s67/s68). */
export const CloseButton = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <View style={styles.closeRow}>
    <PressCard accessibilityLabel={label} onPress={onPress} style={styles.close}>
      <X size={20} color={color.onSurface} />
    </PressCard>
  </View>
);

type VoltRowProps = {
  readonly text: string;
  readonly state: VoltState;
  /** Bump to replay `state` (cheer on submit, celebrate on a new outcome). */
  readonly trigger?: number;
};

/**
 * Quiz spot (spec §6): Volt `md` 20 pt from the edge, bubble 12 pt to its right. The body rect
 * is the spot; the Volt box (rings, glow) overflows it. Reduced motion: Volt draws at rest.
 */
export const VoltRow = ({ text, state, trigger = 0 }: VoltRowProps) => {
  // Pause loops while Rebuild (or anything) is pushed on top.
  const focused = useIsFocused();
  return (
    <View style={styles.voltRow}>
      <View style={styles.spot}>
        <Volt size="md" state={state} trigger={trigger} paused={!focused} style={styles.box} />
      </View>
      <VoltBubble text={text} inset={false} style={styles.bubble} />
    </View>
  );
};

/** Caps section label (ENERGY / SLEEP / SORE?) with its answers under it. */
export const Section = ({ label, children }: { label: string; children: ReactNode }) => (
  <View style={styles.section}>
    <Text style={styles.caps}>{label}</Text>
    {children}
  </View>
);

const styles = StyleSheet.create({
  closeRow: { flexDirection: "row", justifyContent: "flex-end" },
  close: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerLow,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
  },
  voltRow: {
    marginTop: space.sm,
    marginLeft: VOLT_QUIZ_LEFT - space.margin,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: VOLT_BUBBLE_GAP,
  },
  spot: { width: md.width, height: ROW_H },
  box: { position: "absolute", left: -md.left, top: -md.top },
  bubble: { flexShrink: 1, marginRight: 0 },
  section: { gap: space.sm },
  caps: {
    fontFamily: font.labelBold,
    fontSize: type.labelCaps.size,
    lineHeight: type.labelCaps.line,
    letterSpacing: type.labelCaps.size * type.labelCaps.tracking,
    textTransform: "uppercase",
    color: color.onSurfaceVariant,
  },
});
