import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated from "react-native-reanimated";

import { grid, radii, tone } from "@/theme/r5";
import { usePressScale } from "@/ui/motion/micro";

export type CardTone = "surface" | "raised" | "lime" | "lilac";
export type CardSize = "tile" | "hero";

type Props = {
  readonly children: ReactNode;
  /** surface = default. raised = on top of a surface card. lime = the one hero per screen. lilac = data hero. */
  readonly tone?: CardTone;
  /** tile = radius 24, pad 16. hero = radius 32, pad 20. */
  readonly size?: CardSize;
  /** Makes the whole card one button (press scale + haptic). */
  readonly onPress?: () => void;
  readonly accessibilityLabel?: string;
  readonly style?: StyleProp<ViewStyle>;
};

const BG: Record<CardTone, string> = {
  surface: tone.card,
  raised: tone.cardRaised,
  lime: tone.accent,
  lilac: tone.accent2,
};

/** Text colours to use on a card of this tone. */
export const cardInk = (t: CardTone) =>
  t === "lime"
    ? { strong: tone.onAccent, body: tone.onAccent, muted: `${tone.onAccent}b3` }
    : t === "lilac"
      ? { strong: tone.onAccent2, body: tone.onAccent2, muted: `${tone.onAccent2}b3` }
      : { strong: tone.text, body: tone.textBody, muted: tone.textMuted };

/**
 * The one card (spec r5-revamp §4.2). Dark cards carry a hairline; colour cards do not.
 * `overflow: hidden` so a cutout can bleed to the card edge and still be clipped.
 */
export const Card = ({ children, tone: t = "surface", size = "tile", onPress, accessibilityLabel, style }: Props) => {
  const { style: scale, onPressIn, onPressOut } = usePressScale();
  const look = [
    styles.base,
    size === "hero" ? styles.hero : styles.tile,
    { backgroundColor: BG[t] },
    t === "surface" || t === "raised" ? styles.hairline : null,
  ];
  if (!onPress) return <View style={[look, style]}>{children}</View>;
  return (
    <Animated.View style={[scale, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[look, styles.grow]}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  base: { overflow: "hidden" },
  grow: { flexGrow: 1 },
  tile: { borderRadius: radii.tile, padding: grid.x4 },
  hero: { borderRadius: radii.hero, padding: grid.x5 },
  hairline: { borderWidth: StyleSheet.hairlineWidth, borderColor: tone.hairline },
});
