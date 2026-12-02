import { StyleSheet, Text, View } from "react-native";

import { rankCopy } from "@/content/rank";
import { FlameIcon } from "@/features/today/FlameIcon";
import { color, font, type } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { RingStat } from "@/ui/visual";

const SIZE = 180;

type Props = {
  readonly streak: number;
  /** Fill 0..100 toward the next tier (fills from 0 once, reduced motion: instant). */
  readonly pct: number;
};

/** s61 hero: lime ring around the crimson flame, the streak number and DAY STREAK. */
export const StreakRing = ({ streak, pct }: Props) => (
  <View style={styles.box} accessible accessibilityLabel={`${streak} ${rankCopy.dayStreak}`}>
    <RingStat pct={pct} value="" size={SIZE} stroke={12} />
    <View style={styles.inner} pointerEvents="none">
      <FlameIcon size={40} lit={streak > 0} />
      <Text style={styles.number}>{streak}</Text>
      <CapsLabel style={styles.caption}>{rankCopy.dayStreak}</CapsLabel>
    </View>
  </View>
);

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE, alignSelf: "center", alignItems: "center", justifyContent: "center" },
  inner: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" },
  number: {
    marginTop: 4,
    fontVariant: ["tabular-nums"],
    fontFamily: font.display,
    fontSize: 56,
    lineHeight: 56,
    letterSpacing: type.displayLg.tracking * 56,
    color: color.onSurface,
  },
  caption: { marginTop: 4 },
});
