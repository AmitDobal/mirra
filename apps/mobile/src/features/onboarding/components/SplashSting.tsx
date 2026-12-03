import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { brandChrome, brandCopy } from "@/content/onboarding-v3/brand";
import { logger } from "@/lib/logger";
import { grid, tone } from "@/theme/r5";
import { Txt, Volt } from "@/ui/kit";
import { useReducedMotion } from "@/ui/motion";
import { DUR, EASE } from "@/ui/motion/motion-tokens";

import {
  SPLASH_STING_MS,
  SPLASH_WORDMARK_DELAY_MS,
  STING_TIMEOUT_MS,
  stingDeadlineMs,
  type StingGate,
} from "../motion/boot-sting";

const easeOut = Easing.bezier(...EASE.out);
const FROM_SCALE = 0.9;
/** Same size rule as Welcome, so Volt stays put through the cross-fade. */
const voltSize = (height: number): number => (height < 700 ? 160 : 220);

type StingGateHandle = {
  readonly gate: StingGate;
  readonly onEnd: () => void;
  /** First painted frame of the sting: the timeout clock restarts here (capped, `stingDeadlineMs`). */
  readonly onStart: () => void;
  readonly startedAt: number;
};

/**
 * Sting timing for a screen: `gate` feeds `stingSettled` / `bootRoute` (pure, tested).
 * The deadline timer is the only clock; reduced motion never holds.
 */
export const useStingGate = (): StingGateHandle => {
  const reducedMotion = useReducedMotion();
  const startedAt = useRef(Date.now());
  const [stingEnded, setStingEnded] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [firstFrameMs, setFirstFrameMs] = useState<number | null>(null);

  useEffect(() => {
    const left = stingDeadlineMs(reducedMotion, firstFrameMs) - (Date.now() - startedAt.current);
    const id = setTimeout(() => setTimedOut(true), Math.max(0, left));
    return () => clearTimeout(id);
  }, [reducedMotion, firstFrameMs]);

  const onEnd = useCallback(() => setStingEnded(true), []);
  const onStart = useCallback(() => {
    const ms = Date.now() - startedAt.current;
    logger.info("splash.first_frame", { ms });
    setFirstFrameMs((v) => v ?? ms);
  }, []);
  // Only the deadline timer may settle the sting, so the gate's clock stops just short of it.
  const elapsedMs = timedOut ? STING_TIMEOUT_MS : Math.min(Date.now() - startedAt.current, STING_TIMEOUT_MS - 1);
  return { gate: { reducedMotion, stingEnded, elapsedMs }, onEnd, onStart, startedAt: startedAt.current };
};

type SplashStingProps = {
  readonly onEnd: () => void;
  readonly onStart?: () => void;
};

/**
 * Splash (r5 spec §7.3): Volt `idle` scales 0.9 → 1 and fades in over 420 ms; the wordmark
 * fades in 160 ms after. No video: the sting is one image and two transforms, so it starts on
 * the first frame. `onEnd` fires when the beat is over (`SPLASH_STING_MS`). Reduced motion:
 * everything is in place at once and the gate does not wait.
 */
export const SplashSting = ({ onEnd, onStart }: SplashStingProps) => {
  const { height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const t = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    onStart?.();
    if (!reduced) t.value = withTiming(1, { duration: DUR.settle, easing: easeOut });
    const id = setTimeout(onEnd, reduced ? 0 : SPLASH_STING_MS);
    return () => clearTimeout(id);
    // Runs once per mount: the sting never replays.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const arrive = useAnimatedStyle(() => ({
    opacity: t.value,
    transform: [{ scale: FROM_SCALE + (1 - FROM_SCALE) * t.value }],
  }));

  return (
    <View style={styles.root} accessible accessibilityRole="image" accessibilityLabel={brandChrome.splash.a11y}>
      <Animated.View style={arrive}>
        <Volt pose="idle" size={voltSize(height)} paused testID="splash-volt" />
      </Animated.View>
      <Animated.View entering={reduced ? undefined : FadeIn.delay(SPLASH_WORDMARK_DELAY_MS).duration(DUR.quick)}>
        <Txt role="title" center style={styles.wordmark}>
          {brandCopy.splash.options.wordmark}
        </Txt>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", gap: grid.x6, backgroundColor: tone.canvas },
  wordmark: { letterSpacing: 2 },
});
