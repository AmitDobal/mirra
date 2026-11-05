import { useEffect, useState } from "react";
import { AccessibilityInfo, AppState } from "react-native";
import { useReducedMotion as useReanimatedReducedMotion } from "react-native-reanimated";

/**
 * OS Reduce Motion (iOS) / Remove animations (Android). Starts from Reanimated's synchronous
 * read (no first-frame flash of video), then follows live changes from AccessibilityInfo and
 * re-reads on foreground, since users flip the setting in Settings and come back.
 */
export const useReducedMotion = (): boolean => {
  const initial = useReanimatedReducedMotion();
  const [reduced, setReduced] = useState(initial);

  useEffect(() => {
    let alive = true;
    const read = () => {
      AccessibilityInfo.isReduceMotionEnabled()
        .then((value) => {
          if (alive) setReduced(value);
        })
        .catch(() => undefined);
    };
    read();
    const change = AccessibilityInfo.addEventListener("reduceMotionChanged", (value) => {
      if (alive) setReduced(value);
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

  return reduced;
};
