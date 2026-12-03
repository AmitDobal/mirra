import { StyleSheet, View } from "react-native";

import { grid, radii, tone } from "@/theme/r5";
import { Txt, Volt } from "@/ui/kit";

import type { CoachLine as Line } from "./today-coach";

type Props = {
  readonly coach: Line;
  /** Pause Volt's breathing while Today is not the focused tab. */
  readonly paused?: boolean;
};

/**
 * Volt and his one line (spec r5-revamp §8 Today). The row is one VoiceOver element that
 * reads the line; Volt himself is decorative here.
 */
export const CoachLine = ({ coach, paused = false }: Props) => (
  <View accessible accessibilityRole="text" accessibilityLabel={`Coach: ${coach.line}`} style={styles.row}>
    <Volt pose={coach.pose} size={64} paused={paused} />
    <View style={styles.bubble}>
      <Txt role="subhead" numberOfLines={2}>
        {coach.line}
      </Txt>
    </View>
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: grid.x2 },
  bubble: {
    minWidth: 0,
    flexShrink: 1,
    minHeight: 48,
    justifyContent: "center",
    borderRadius: radii.tile,
    borderBottomLeftRadius: grid.x2,
    paddingHorizontal: grid.x4,
    paddingVertical: grid.x3,
    backgroundColor: tone.cardRaised,
  },
});
