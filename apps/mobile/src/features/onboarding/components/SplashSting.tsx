import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View, useWindowDimensions, type ImageSourcePropType } from "react-native";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { brandChrome, brandCopy } from "@/content/onboarding-v3/brand";
import { Volt } from "@/features/volt";
import { logger } from "@/lib/logger";
import { MOTION_CLIPS } from "@/motion/clips.generated";
import { color, font, type } from "@/theme/tokens";
import { MotionClip, loadMotionVideo, preloadMotion, useReducedMotion } from "@/ui/motion";

import { STING_TIMEOUT_MS, stingDeadlineMs, type StingGate } from "../motion/boot-sting";
import {
  HANDOFF_FADE_MS,
  HANDOFF_START,
  SPLASH_WORDMARK_LINE,
  clipEnded,
  fadeDone,
  splashLayout,
} from "../motion/splash-handoff";
import { ClipFeather } from "./ClipFeather";

const clip = MOTION_CLIPS["volt-splash"];
/** Clock fallback for the clip end (ms past its duration). */
const END_SLACK_MS = 80;
/**
 * Transparent 1×1 PNG. The sting's poster is its *last* frame (Volt + wordmark); covering
 * the first video frame with it would flash the end state, so video mode starts on the
 * slot's `surface` fill, which matches frame 0 and the native splash.
 */
const BLANK: ImageSourcePropType = {
  uri: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
};

/** Warm the next brand-moment posters while the sting plays (no empty slot on welcome). */
const NEXT_POSTERS = [MOTION_CLIPS["volt-welcome"].poster, MOTION_CLIPS["volt-think"].poster];

type StingGateHandle = {
  readonly gate: StingGate;
  readonly onEnd: () => void;
  /** Clip's first frame: the timeout clock restarts here (capped, `stingDeadlineMs`). */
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

  useEffect(() => {
    void preloadMotion(NEXT_POSTERS);
  }, []);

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
 * S01c — `volt-splash` once (the energy line forms Volt + MIRRA). On its last frame the
 * live `<Volt>` (idle, lg) and the wordmark mount under the clip at the same rects, the
 * clip fades out over 160 ms and unmounts, so Volt never jumps. Reduced motion: poster.
 */
export const SplashSting = ({ onEnd, onStart }: SplashStingProps) => {
  const window = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const layout = splashLayout(window);
  const expectVideo = !reducedMotion && loadMotionVideo() !== null;
  const [posterMode, setPosterMode] = useState(!expectVideo);
  const [handoff, setHandoff] = useState(HANDOFF_START);
  const tokenRef = useRef(handoff.token);
  tokenRef.current = handoff.token;
  const clipOpacity = useSharedValue(1);
  const clipStyle = useAnimatedStyle(() => ({ opacity: clipOpacity.value }));

  const handleMode = useCallback((mode: "video" | "poster") => setPosterMode(mode === "poster"), []);
  const finishFade = useCallback((token: number) => setHandoff((h) => fadeDone(h, token)), []);

  const handleEnd = useCallback(() => {
    onEnd();
    // Poster mode already shows the end frame; the hand-off is for the video only.
    if (posterMode) return;
    const token = tokenRef.current;
    setHandoff((h) => clipEnded(h, token));
  }, [onEnd, posterMode]);

  // `playToEnd` can arrive late while the JS thread is busy at boot; the clip's own clock
  // (first frame + duration) ends the sting too. Both paths are idempotent.
  const handleEndRef = useRef(handleEnd);
  handleEndRef.current = handleEnd;
  const endTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (endTimer.current) clearTimeout(endTimer.current);
  }, []);
  const handleFirstFrame = useCallback(() => {
    onStart?.();
    if (endTimer.current) return;
    endTimer.current = setTimeout(() => handleEndRef.current(), clip.durationMs + END_SLACK_MS);
  }, [onStart]);

  useEffect(() => {
    if (handoff.phase !== "live") return;
    const token = handoff.token;
    clipOpacity.value = withTiming(0, { duration: HANDOFF_FADE_MS }, (done) => {
      if (done) runOnJS(finishFade)(token);
    });
  }, [handoff, clipOpacity, finishFade]);

  const live = handoff.phase !== "clip";
  const { slot, volt, wordmark } = layout;

  return (
    <View style={styles.root} accessibilityRole="image" accessibilityLabel={brandChrome.splash.a11y}>
      {live ? (
        <>
          <Volt
            size="lg"
            state="idle"
            style={[styles.abs, { left: volt.left, top: volt.top }]}
            testID="splash-volt-live"
          />
          <Text
            style={[styles.abs, styles.wordmark, wordmark]}
            accessible={false}
            importantForAccessibility="no"
          >
            {brandCopy.splash.options.wordmark}
          </Text>
        </>
      ) : null}
      {handoff.phase !== "done" ? (
        <Animated.View style={[styles.abs, slot, clipStyle]}>
          <MotionClip
            source={clip.source}
            poster={posterMode ? clip.poster : BLANK}
            aspect={clip.w / clip.h}
            loop={false}
            bg="surface"
            onEnd={handleEnd}
            onFirstFrame={handleFirstFrame}
            onModeChange={handleMode}
          />
          <ClipFeather width={slot.width} height={slot.height} />
        </Animated.View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.surface },
  abs: { position: "absolute" },
  wordmark: {
    textAlign: "center",
    fontFamily: font.headline,
    fontSize: type.headlineLg.size,
    lineHeight: SPLASH_WORDMARK_LINE,
    letterSpacing: 0.06 * type.headlineLg.size,
    color: color.onSurface,
  },
});
