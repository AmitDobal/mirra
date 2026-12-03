import { StyleSheet, Text, View } from "react-native";

import { tone } from "@/theme/r5";
import { font, radius } from "@/theme/tokens";

/** Stitch s06e delta pill: lime hairline, lime 15 % tint, lime 14 pt text ("−13 lb", "±3 lb"). */
export const LimePill = ({ text }: { readonly text: string }) => (
  <View style={styles.pill}>
    <View style={styles.tint} />
    <Text style={styles.text}>{text}</Text>
  </View>
);

const styles = StyleSheet.create({
  pill: {
    overflow: "hidden",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: tone.accent,
  },
  tint: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: tone.accent, opacity: 0.15 },
  text: { fontFamily: font.label, fontSize: 14, lineHeight: 20, color: tone.accent },
});
