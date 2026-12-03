import { ChevronRight } from "lucide-react-native";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated from "react-native-reanimated";

import { ENTRY } from "@/content/guide";
import { grid, radii, tone } from "@/theme/r5";
import { Tag, Txt, Volt } from "@/ui/kit";
import { usePressScale } from "@/ui/motion/micro";

import { voltBarLabel, type CoachLine as Line } from "./today-coach";

/** iPhone SE and other short phones: smaller Volt, one line (spec r6-discoverability §2). */
export const SHORT_SCREEN = 700;

type Props = {
  readonly coach: Line;
  readonly isPro: boolean;
  /** The first-run guide just closed: Volt cheers for one beat. */
  readonly cheer?: boolean;
  /** Pause Volt's breathing while Today is not the focused tab. */
  readonly paused?: boolean;
  readonly onPress: () => void;
};

/**
 * The Volt bar (spec r6-discoverability §2): Volt, his one line, and `Ask Volt` under it.
 * The whole row is one button to the coach chat, so the coach is one tap from Today. A free
 * account sees a lilac `Pro` tag next to `Ask Volt`; the tap opens the Pro sheet. No loop
 * and no glow: Volt's breathing is the only motion, and the press is a scale.
 */
export const VoltBar = ({ coach, isPro, cheer = false, paused = false, onPress }: Props) => {
  const short = useWindowDimensions().height < SHORT_SCREEN;
  const { style, onPressIn, onPressOut } = usePressScale();
  return (
    <Animated.View style={style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={voltBarLabel(coach.line, isPro)}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={styles.row}
      >
        <Volt pose={cheer ? "cheer" : coach.pose} size={short ? 48 : 56} paused={paused} />
        <View style={styles.bubble}>
          <Txt role="subhead" numberOfLines={short ? 1 : 2} fit={short}>
            {coach.line}
          </Txt>
          <View style={styles.ask}>
            <Txt role="bodySm" ink="muted" numberOfLines={1}>
              {ENTRY.askVolt}
            </Txt>
            {isPro ? null : <Tag tone="lilac" label={ENTRY.pro} />}
            <View style={styles.flex} />
            <ChevronRight size={18} color={tone.textMuted} />
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: grid.x2 },
  bubble: {
    minWidth: 0,
    flex: 1,
    gap: grid.x1,
    borderRadius: radii.tile,
    borderBottomLeftRadius: grid.x2,
    paddingHorizontal: grid.x4,
    paddingVertical: grid.x3,
    backgroundColor: tone.cardRaised,
  },
  ask: { minHeight: 28, flexDirection: "row", alignItems: "center", gap: grid.x2 },
  flex: { minWidth: 0, flex: 1 },
});
