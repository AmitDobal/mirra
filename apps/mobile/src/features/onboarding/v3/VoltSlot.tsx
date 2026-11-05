import { StyleSheet, View } from "react-native";

import { color, radius } from "@/theme/tokens";

/** Rendered sizes from the Volt spec (arch §4.1/§4.3): md 48×60 quiz spot, lg 96×120 center. */
const SIZE = {
  md: { w: 48, h: 60, eyeW: 5, eyeH: 11, gap: 9, shadow: 34 },
  lg: { w: 96, h: 120, eyeW: 10, eyeH: 22, gap: 18, shadow: 68 },
} as const;

type Props = { readonly size?: keyof typeof SIZE };

/**
 * Placeholder where `VoltHost` (AMI-192/195) mounts Volt. Static idle pose drawn from tokens so
 * screens match Stitch until the live host lands; decorative, hidden from screen readers.
 * AMI-195 swaps this for the host spot.
 */
export const VoltSlot = ({ size = "md" }: Props) => {
  const s = SIZE[size];
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: s.w, alignItems: "center" }}
    >
      <View style={[styles.body, { width: s.w, height: s.h }]}>
        <View style={[styles.eyes, { gap: s.gap, top: s.h * 0.3 }]}>
          <View style={[styles.eye, { width: s.eyeW, height: s.eyeH }]} />
          <View style={[styles.eye, { width: s.eyeW, height: s.eyeH }]} />
        </View>
      </View>
      <View style={[styles.shadow, { width: s.shadow }]} />
    </View>
  );
};

const styles = StyleSheet.create({
  body: { borderRadius: radius.full, backgroundColor: color.primaryFixed, alignItems: "center" },
  eyes: { position: "absolute", flexDirection: "row" },
  eye: { borderRadius: radius.full, backgroundColor: color.onPrimaryFixed },
  shadow: { height: 6, marginTop: 4, borderRadius: radius.full, backgroundColor: color.surfaceContainerLowest },
});
