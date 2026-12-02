import { useCallback, useEffect, useRef } from "react";
import Animated, { useAnimatedRef, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { haptics } from "@/lib/haptics";

type Input = {
  readonly horizontal: boolean;
  /** pt per index. */
  readonly step: number;
  readonly count: number;
  readonly index: number;
  /** Called on the JS thread only when the snapped index changes (throttled to value changes). */
  readonly onIndex: (index: number) => void;
};

/**
 * Snap-scroll for the age wheel and the rulers (pure JS + Reanimated, no native deps).
 * The scroll handler runs on the UI thread and only crosses to JS when the index changes;
 * each change ticks `haptics.select()`. `scrollToIndex` drives taps / a11y steps.
 */
export const useSnapScroll = ({ horizontal, step, count, index, onIndex }: Input) => {
  const ref = useAnimatedRef<Animated.ScrollView>();
  const last = useSharedValue(index);
  const placed = useRef(false);
  /** Last index this hook reported; renders echoing it are not external changes. */
  const emitted = useRef(index);
  const onIndexRef = useRef(onIndex);
  onIndexRef.current = onIndex;

  const emit = useCallback((i: number) => {
    emitted.current = i;
    haptics.select();
    onIndexRef.current(i);
  }, []);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      const off = horizontal ? e.contentOffset.x : e.contentOffset.y;
      const i = Math.min(count - 1, Math.max(0, Math.round(off / step)));
      if (i !== last.value) {
        last.value = i;
        scheduleOnRN(emit, i);
      }
    },
  });

  const to = useCallback(
    (i: number, animated: boolean) => {
      const off = i * step;
      ref.current?.scrollTo(horizontal ? { x: off, y: 0, animated } : { x: 0, y: off, animated });
    },
    [horizontal, step, ref],
  );

  /** Place the initial value once the content is measured (Android ignores `contentOffset`). */
  const onContentSizeChange = useCallback(() => {
    if (placed.current) return;
    placed.current = true;
    emitted.current = index;
    last.value = index;
    to(index, false);
  }, [index, last, to]);

  // Value changed from outside (first-visit default, unit switch): jump without a tick.
  useEffect(() => {
    if (!placed.current || index === emitted.current) return;
    emitted.current = index;
    last.value = index;
    to(index, false);
  }, [index, last, to]);

  const scrollToIndex = useCallback(
    (i: number) => to(Math.min(count - 1, Math.max(0, i)), true),
    [count, to],
  );

  return { ref, onScroll, onContentSizeChange, scrollToIndex };
};
