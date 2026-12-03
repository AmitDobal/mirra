import * as SecureStore from "expo-secure-store";
import { useEffect, useRef, useState } from "react";
import { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

import { haptics } from "@/lib/haptics";
import { errorMessage, logger } from "@/lib/logger";
import { MICRO, useReducedMotion } from "@/ui/motion";

import { parseSeen, shouldPop } from "./seen-model";

/**
 * One pop (0.6 → 1.08 → 1, success haptic) when `level` climbed since the last visit, then
 * remembers `level` on this device. `null` = no level yet (nothing stored, nothing popped).
 * Reduced motion: haptic only. Returns the animated style for the badge / node. `onPop` runs
 * once with the pop (the Rank screen uses it to make Volt celebrate).
 */
export const useSeenPop = (key: string, level: number | null, onPop?: () => void) => {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const [popped, setPopped] = useState(false);
  const notify = useRef(onPop);
  notify.current = onPop;

  useEffect(() => {
    if (level === null) return;
    let alive = true;
    void SecureStore.getItemAsync(key)
      .then((raw) => {
        if (!alive) return;
        if (!popped && shouldPop(parseSeen(raw), level)) {
          setPopped(true);
          haptics.success();
          notify.current?.();
          if (!reduced) {
            scale.value = MICRO.checkPopFrom;
            scale.value = withSequence(
              withTiming(MICRO.checkPopPeak, { duration: MICRO.checkPopMs * 0.6 }),
              withTiming(1, { duration: MICRO.checkPopMs * 0.4 }),
            );
          }
        }
        if (parseSeen(raw) !== level) return SecureStore.setItemAsync(key, String(level));
        return undefined;
      })
      .catch((err: unknown) => logger.warn("tier.seen_failed", { key, message: errorMessage(err) }));
    return () => {
      alive = false;
    };
  }, [key, level, popped, reduced, scale]);

  return useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
};
