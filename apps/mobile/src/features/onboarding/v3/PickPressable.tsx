import { useEffect, useRef } from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";

import { useReducedMotion } from "@/ui/motion";
import { MICRO } from "@/ui/motion/micro-model";
import { DUR, PRESS, SPRING } from "@/ui/motion/motion-tokens";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, "style"> & {
  readonly selected: boolean;
  readonly style?: StyleProp<ViewStyle>;
};

/**
 * A quiz answer the user picks (r5 spec §7.3 "Quiz step"): press scale 0.97, then one
 * selection spring 0.94 → 1 when it becomes selected. One scale transform, so layout never
 * moves. Haptics stay with the caller (`select` on the pick). Reduced motion: no movement.
 */
export const PickPressable = ({ selected, style, onPressIn, onPressOut, ...rest }: Props) => {
  const reduced = useReducedMotion();
  const press = useSharedValue(1);
  const pick = useSharedValue(1);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced || !selected) {
      pick.value = 1;
      return;
    }
    pick.value = MICRO.selectFrom;
    pick.value = withSpring(1, SPRING.snappy);
  }, [selected, reduced, pick]);

  const scale = useAnimatedStyle(() => ({ transform: [{ scale: press.value * pick.value }] }));

  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => {
        if (!reduced) press.value = withTiming(PRESS.scale, { duration: DUR.tap });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        if (!reduced) press.value = withTiming(1, { duration: DUR.quick });
        onPressOut?.(e);
      }}
      style={[style, scale]}
    />
  );
};
