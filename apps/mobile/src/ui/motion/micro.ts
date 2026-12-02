import { useEffect, useRef, useState } from "react";
import {
  Easing,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { haptics } from "@/lib/haptics";

import { countUpValue, MICRO } from "./micro-model";
import { useReducedMotion } from "./use-reduced-motion";

/** Press scale 0.97 + light haptic. Spread `handlers` on a Pressable, apply `style` to an Animated.View. */
export const usePressScale = () => {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return {
    style,
    onPressIn: () => {
      haptics.step();
      if (!reduced) scale.value = withTiming(MICRO.pressScale, { duration: MICRO.pressInMs });
    },
    onPressOut: () => {
      if (!reduced) scale.value = withTiming(1, { duration: MICRO.pressOutMs });
    },
  };
};

/** Bar / ring fill from 0 to `pct` (0..100) on mount, then follows changes. Style carries `width: %`. */
export const useFillOnMount = (pct: number) => {
  const reduced = useReducedMotion();
  const p = useSharedValue(reduced ? pct : 0);
  useEffect(() => {
    p.value = reduced
      ? pct
      : withTiming(pct, { duration: MICRO.fillMs, easing: Easing.out(Easing.cubic) });
  }, [pct, reduced, p]);
  const style = useAnimatedStyle(() => ({ width: `${p.value}%` }));
  return { style, progress: p };
};

/** Integer that counts 0 → `to` in 600 ms on mount (and from the old value on change). Reduced: `to`. */
export const useCountUp = (to: number): number => {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? to : 0);
  const from = useRef(reduced ? to : 0);
  const p = useSharedValue(1);
  // Capture plain numbers, not the ref: a ref passed to a worklet is frozen, and the UI-thread
  // callback may only call worklets (countUpValue is one).
  const start = from.current;
  useAnimatedReaction(
    () => p.value,
    (v) => {
      runOnJS(setShown)(countUpValue(start, to, v));
    },
    [to, start],
  );
  useEffect(() => {
    if (reduced) {
      setShown(to);
      from.current = to;
      return;
    }
    p.value = 0;
    p.value = withTiming(1, { duration: MICRO.countUpMs, easing: Easing.out(Easing.cubic) });
    const id = setTimeout(() => {
      from.current = to;
    }, MICRO.countUpMs);
    return () => clearTimeout(id);
  }, [to, reduced, p]);
  return reduced ? to : shown;
};

/** Digit roll on change: text rises 8 pt and fades in over 250 ms. Not on first mount. */
export const useDigitRoll = (value: string | number) => {
  const reduced = useReducedMotion();
  const first = useRef(true);
  const t = useSharedValue(1);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced) return;
    t.value = 0;
    t.value = withTiming(1, { duration: MICRO.digitRollMs, easing: Easing.out(Easing.cubic) });
  }, [value, reduced, t]);
  return useAnimatedStyle(() => ({
    opacity: t.value,
    transform: [{ translateY: (1 - t.value) * MICRO.digitRise }],
  }));
};

/** Check pop 0.6 → 1.08 → 1 + success haptic each time `fired` flips to true. */
export const useCheckPop = (fired: boolean) => {
  const reduced = useReducedMotion();
  const scale = useSharedValue(fired ? 1 : MICRO.checkPopFrom);
  const prev = useRef(fired);
  useEffect(() => {
    if (fired && !prev.current) {
      haptics.success();
      if (reduced) scale.value = 1;
      else {
        scale.value = MICRO.checkPopFrom;
        scale.value = withSequence(
          withTiming(MICRO.checkPopPeak, { duration: MICRO.checkPopMs * 0.6 }),
          withTiming(1, { duration: MICRO.checkPopMs * 0.4 }),
        );
      }
    } else if (!fired) scale.value = MICRO.checkPopFrom;
    else scale.value = 1;
    prev.current = fired;
  }, [fired, reduced, scale]);
  return useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
};

/** Selection spring for chips / tiles: springs up from 0.94 when `selected` turns true. */
export const useSelectSpring = (selected: boolean) => {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced || !selected) {
      scale.value = 1;
      return;
    }
    scale.value = MICRO.selectFrom;
    scale.value = withSpring(1, { damping: 12, stiffness: 220 });
  }, [selected, reduced, scale]);
  return useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
};
