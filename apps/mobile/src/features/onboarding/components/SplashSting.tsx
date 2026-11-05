import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View, type ImageSourcePropType } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { onboardingMotionCopy } from "@/content/onboarding-motion";
import { MOTION_CLIPS } from "@/motion/clips.generated";
import { color } from "@/theme/tokens";
import { MotionClip, loadMotionVideo, preloadMotion, useReducedMotion } from "@/ui/motion";

import { STING_TIMEOUT_MS, stingHoldMs, type StingGate } from "../motion/boot-sting";

const clip = MOTION_CLIPS["splash-sting"];
/** S01b slot (pt). The clip vignettes to `surface`, so the slot has no visible edge. */
const SLOT = 240;
/**
 * Transparent 1×1 PNG. The sting's poster is its *last* frame (wordmark); covering the
 * first video frame with it would flash the end state, so video mode starts on the slot's
 * `surface` fill, which matches frame 0 and the native splash.
 */
const BLANK: ImageSourcePropType = {
  uri: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
};

/** Warm the next brand-moment posters while the sting plays (no empty card on welcome). */
const NEXT_POSTERS = [MOTION_CLIPS["welcome-hero"].poster, MOTION_CLIPS["generating-blueprint"].poster];

/**
 * Sting timing for a screen: `gate` feeds `stingSettled` / `bootRoute` (pure, tested).
 * The hold timer is the only clock; reduced motion never holds.
 */
export const useStingGate = (): { gate: StingGate; onEnd: () => void; startedAt: number } => {
  const reducedMotion = useReducedMotion();
  const startedAt = useRef(Date.now());
  const [stingEnded, setStingEnded] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setTimedOut(true), stingHoldMs(reducedMotion));
    return () => clearTimeout(id);
  }, [reducedMotion]);

  useEffect(() => {
    void preloadMotion(NEXT_POSTERS);
  }, []);

  const onEnd = useCallback(() => setStingEnded(true), []);
  const elapsedMs = timedOut ? STING_TIMEOUT_MS : Date.now() - startedAt.current;
  return { gate: { reducedMotion, stingEnded, elapsedMs }, onEnd, startedAt: startedAt.current };
};

type SplashStingProps = {
  readonly onEnd: () => void;
};

/** S01b — `splash-sting` once, holding its last frame (= Stitch S01b) until the route swaps. */
export const SplashSting = ({ onEnd }: SplashStingProps) => {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const expectVideo = !reducedMotion && loadMotionVideo() !== null;
  const [posterMode, setPosterMode] = useState(!expectVideo);
  const handleMode = useCallback((mode: "video" | "poster") => setPosterMode(mode === "poster"), []);

  return (
    <View
      style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      accessibilityRole="image"
      accessibilityLabel={onboardingMotionCopy.splash.a11y}
    >
      <View style={styles.slot}>
        <MotionClip
          source={clip.source}
          poster={posterMode ? clip.poster : BLANK}
          aspect={clip.w / clip.h}
          loop={false}
          bg="surface"
          onEnd={onEnd}
          onModeChange={handleMode}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surface,
  },
  slot: {
    width: SLOT,
  },
});
