import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, { Easing, FadeInDown, ReduceMotion } from "react-native-reanimated";

type Props = {
  /** Start delay in ms; null renders the final state (reduced motion). */
  readonly delay: number | null | undefined;
  readonly durationMs: number;
  readonly rise: number;
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
};

/**
 * One reveal item (AMI-191): fades in and rises `rise` pt with expo-out. Gating is decided by
 * `reveal-motion.ts` (null delay = static), so Reanimated's own reduce-motion check is off.
 */
export const RevealRise = ({ delay, durationMs, rise, style, children }: Props) => {
  const entering =
    delay === null || delay === undefined
      ? undefined
      : FadeInDown.duration(durationMs)
          .delay(delay)
          .easing(Easing.out(Easing.exp))
          .withInitialValues({ opacity: 0, transform: [{ translateY: rise }] })
          .reduceMotion(ReduceMotion.Never);
  return (
    <Animated.View entering={entering} style={style}>
      {children}
    </Animated.View>
  );
};
