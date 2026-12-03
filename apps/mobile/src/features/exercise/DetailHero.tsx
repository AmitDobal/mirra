import { memo } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { Easing, FadeInDown } from "react-native-reanimated";

import { PersonCutout } from "@/features/person/PersonCutout";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Tag, Txt, type PersonSlot } from "@/ui/kit";
import { DUR, EASE, ENTER } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

type Props = {
  /** Athlete pose for this lift (`heroSlot`); the picture follows the user's sex. */
  readonly pose: PersonSlot;
  readonly name: string;
  /** First chip (muscle) is lilac; the rest are neutral. */
  readonly chips: readonly string[];
};

/** Card height for a content width: 16:10, capped so a tablet does not get a huge card. */
const FRAME_RATIO = 10 / 16;
const MAX_FRAME_W = 480;
const easeOut = Easing.bezier(...EASE.out);

/**
 * Exercise detail top block (r5, audit W-04; AMI-239): the lift name and its tags on canvas,
 * then the demo athlete on a lime card. The athlete is a cutout of the user's sex in the
 * lift's pose. It rises in once, after the card, and is still under reduced motion.
 */
export const DetailHero = memo(({ pose, name, chips }: Props) => {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const frameH = Math.round(Math.min(width - 2 * layout.margin, MAX_FRAME_W) * FRAME_RATIO);
  const figure = Math.max(frameH - 2 * grid.x2, 0);
  return (
    <View style={styles.root}>
      <Txt role="title" header numberOfLines={2} fit>
        {name}
      </Txt>
      {chips.length ? (
        <View style={styles.chips}>
          {chips.map((c, i) => (
            <Tag key={`${c}-${i}`} tone={i === 0 ? "lilac" : "neutral"} label={c} />
          ))}
        </View>
      ) : null}
      <View
        testID="exercise-hero"
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${name} demo`}
        style={[styles.frame, { height: frameH }]}
      >
        <Animated.View
          key={pose}
          entering={
            reduced
              ? undefined
              : FadeInDown.duration(DUR.settle)
                  .delay(DUR.quick)
                  .easing(easeOut)
                  .withInitialValues({ opacity: 0, transform: [{ translateY: ENTER.rise }] })
          }
        >
          <PersonCutout name={pose} size={figure} />
        </Animated.View>
      </View>
    </View>
  );
});
DetailHero.displayName = "DetailHero";

const styles = StyleSheet.create({
  root: { gap: grid.x3 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: grid.x2 },
  frame: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: radii.tile,
    backgroundColor: tone.accent,
  },
});
