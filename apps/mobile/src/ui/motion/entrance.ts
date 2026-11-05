import { Easing, FadeInDown } from "react-native-reanimated";

import { ENTRANCE, entranceDelay } from "./motion-model";

/**
 * §5 content entrance for quiz screens: item rises 8 pt and fades in, 240 ms, 30 ms stagger,
 * first 6 items only. Pass the result to an `Animated.View`'s `entering`. Returns undefined
 * under reduced motion or past the cap, so those items render in their end state.
 *
 *   const reduced = useReducedMotion();
 *   <Animated.View entering={entrance(i, reduced)}>…</Animated.View>
 */
export const entrance = (index: number, reducedMotion: boolean) => {
  const delay = entranceDelay(index, reducedMotion);
  if (delay === null) return undefined;
  return FadeInDown.duration(ENTRANCE.durationMs)
    .delay(delay)
    .easing(Easing.out(Easing.cubic))
    .withInitialValues({ opacity: 0, transform: [{ translateY: ENTRANCE.rise }] });
};
