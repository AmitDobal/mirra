import { useEffect, useState } from "react";
import { AccessibilityInfo, AppState } from "react-native";
import { useReducedMotion as useReanimatedReducedMotion } from "react-native-reanimated";

/**
 * Dev-only `EXPO_PUBLIC_FORCE_REDUCED_MOTION=1` forces true (headless screenshot runs).
 * OS Reduce Motion (iOS) / Remove animations (Android). Starts from Reanimated's synchronous
 * read (no first-frame flash of video), then follows live changes from AccessibilityInfo and
 * re-reads on foreground, since users flip the setting in Settings and come back.
 */
export const useReducedMotion = (): boolean => {
  const forced = __DEV__ && process.env.EXPO_PUBLIC_FORCE_REDUCED_MOTION === "1";
  const initial = useReanimatedReducedMotion() || forced;
  const [reduced, setReduced] = useState(initial);

  useEffect(() => {
    let alive = true;
    const read = () => {
      AccessibilityInfo.isReduceMotionEnabled()
        .then((value) => {
          if (alive) setReduced(value || forced);
        })
        .catch(() => undefined);
    };
    read();
    const change = AccessibilityInfo.addEventListener("reduceMotionChanged", (value) => {
      if (alive) setReduced(value || forced);
    });
    const app = AppState.addEventListener("change", (state) => {
      if (state === "active") read();
    });
    return () => {
      alive = false;
      change.remove();
      app.remove();
    };
  }, []);

  return reduced || forced;
};
