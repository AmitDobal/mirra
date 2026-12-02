import { useEffect, useRef } from "react";
import { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

import { MICRO, useReducedMotion } from "@/ui/motion";

/**
 * Check pop (0.6 → 1.08 → 1) each time `key` changes, never on mount. No haptic: the set circle's
 * `useCheckPop` already buzzes for the same log. Reduced motion: stays at 1.
 */
export const usePopOnChange = (key: unknown) => {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced) return;
    scale.value = MICRO.checkPopFrom;
    scale.value = withSequence(
      withTiming(MICRO.checkPopPeak, { duration: MICRO.checkPopMs * 0.6 }),
      withTiming(1, { duration: MICRO.checkPopMs * 0.4 }),
    );
  }, [key, reduced, scale]);
  return useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
};
