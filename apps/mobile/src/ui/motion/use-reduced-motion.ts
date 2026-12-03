import { useSyncExternalStore } from "react";
import { AccessibilityInfo, AppState } from "react-native";
import { useReducedMotion as useReanimatedReducedMotion } from "react-native-reanimated";

import { createReducedMotionStore } from "./reduced-motion-store";

/** One AccessibilityInfo + AppState listener pair for every caller (AMI-231). */
const store = createReducedMotionStore({
  read: () => AccessibilityInfo.isReduceMotionEnabled(),
  onChange: (cb) => {
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", cb);
    return () => sub.remove();
  },
  onForeground: (cb) => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") cb();
    });
    return () => sub.remove();
  },
});

/**
 * Dev-only `EXPO_PUBLIC_FORCE_REDUCED_MOTION=1` forces true (headless screenshot runs).
 * OS Reduce Motion (iOS) / Remove animations (Android). Starts from Reanimated's synchronous
 * read (no first-frame flash of video), then follows live changes from AccessibilityInfo and
 * re-reads on foreground, since users flip the setting in Settings and come back.
 */
export const useReducedMotion = (): boolean => {
  const forced = __DEV__ && process.env.EXPO_PUBLIC_FORCE_REDUCED_MOTION === "1";
  const initial = useReanimatedReducedMotion();
  const reduced = useSyncExternalStore(store.subscribe, () => store.get(initial));
  return reduced || forced;
};
