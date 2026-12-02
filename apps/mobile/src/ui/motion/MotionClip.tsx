import type { VideoContentFit, VideoSource } from "expo-video";
import { useIsFocused } from "expo-router";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  AppState,
  StyleSheet,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { color } from "@/theme/tokens";

import { POSTER_FADE_MS, clipMode, posterEndDelay, shouldPlay } from "./motion-model";
import { loadMotionVideo } from "./native-video";
import { useReducedMotion } from "./use-reduced-motion";

/** Canvas tokens a clip may be rendered on (arch §4.3). */
export type ClipBg = "background" | "surface" | "surfaceContainerLowest" | "surfaceContainerLow";

export type MotionClipProps = {
  /** `require("…/clip.mp4")` (a bundled asset). */
  readonly source: VideoSource;
  /** `require("…/clip.poster.webp|png")`: first paint, reduced motion, and fallback. */
  readonly poster: ImageSourcePropType;
  /** Width / height of the slot (e.g. 350 / 160). */
  readonly aspect: number;
  /** Loop forever (default) or play once and hold the last frame. */
  readonly loop?: boolean;
  /** Autoplay intent; false pauses. Default true. */
  readonly playing?: boolean;
  /** Once-clips: fires once per mount at the end (or 600 ms into a poster-only clip). */
  readonly onEnd?: () => void;
  /** Video mode: the first decoded frame is on screen (playback really started). */
  readonly onFirstFrame?: () => void;
  readonly contentFit?: VideoContentFit;
  /** Slot colour token the clip was rendered on (hides YUV edges). */
  readonly bg?: ClipBg;
  readonly style?: StyleProp<ViewStyle>;
  /** Dev / test only: reports which mode rendered. */
  readonly onModeChange?: (mode: "video" | "poster") => void;
};

/** Any render error inside the native view drops back to the poster. */
class VideoBoundary extends Component<{ onError: () => void; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const useAppActive = () => {
  const [active, setActive] = useState(AppState.currentState === "active");
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => setActive(s === "active"));
    return () => sub.remove();
  }, []);
  return active;
};

/**
 * Decorative HyperFrames clip (arch onboarding-v2-motion §4.2): muted, mixes with the user's
 * audio, no controls, poster on top until the first frame then a 150 ms fade, pauses when the
 * screen blurs or the app backgrounds. Reduced motion, a missing ExpoVideo module, or a player
 * error all show the poster only. One playing clip per screen.
 */
export const MotionClip = ({
  source,
  poster,
  aspect,
  loop = true,
  playing = true,
  onEnd,
  onFirstFrame,
  contentFit = "cover",
  bg = "surfaceContainerLow",
  style,
  onModeChange,
}: MotionClipProps) => {
  const reducedMotion = useReducedMotion();
  const focused = useIsFocused();
  const appActive = useAppActive();
  const [failed, setFailed] = useState(false);
  const Native = loadMotionVideo();
  const mode = clipMode({ nativeAvailable: Native !== null, reducedMotion, failed });
  const play = shouldPlay({ mode, playing, focused, appActive });

  const posterOpacity = useSharedValue(1);
  const posterStyle = useAnimatedStyle(() => ({ opacity: posterOpacity.value }));
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;
  const onFirstFrameRef = useRef(onFirstFrame);
  onFirstFrameRef.current = onFirstFrame;
  const ended = useRef(false);
  // One end per mount, whichever path (video playToEnd or poster hold) gets there first.
  const fireEnd = useCallback(() => {
    if (ended.current) return;
    ended.current = true;
    onEndRef.current?.();
  }, []);

  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    onModeChange?.(mode);
    // Poster mode shows it; (re)entering video starts covered until the first frame.
    cancelAnimation(posterOpacity);
    posterOpacity.value = 1;
  }, [mode, onModeChange, posterOpacity]);

  // Poster-only once-clips still end so stings never stall a flow.
  useEffect(() => {
    const delay = posterEndDelay(mode, loop, playing && focused);
    if (delay === null) return;
    const id = setTimeout(fireEnd, delay);
    return () => clearTimeout(id);
  }, [mode, loop, playing, focused, fireEnd]);

  const handleFirstFrame = useCallback(() => {
    // A queued first-frame event can land after a switch to poster mode; ignore it.
    if (modeRef.current !== "video") return;
    posterOpacity.value = withTiming(0, { duration: POSTER_FADE_MS });
    onFirstFrameRef.current?.();
  }, [posterOpacity]);
  const handleFail = useCallback(() => setFailed(true), []);

  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.slot, { aspectRatio: aspect, backgroundColor: color[bg] }, style]}
    >
      {mode === "video" && Native ? (
        <VideoBoundary onError={handleFail}>
          <Native.MotionVideo
            source={source}
            loop={loop}
            play={play}
            contentFit={contentFit}
            onEnd={fireEnd}
            onError={handleFail}
            onFirstFrame={handleFirstFrame}
          />
        </VideoBoundary>
      ) : null}
      <Animated.Image
        source={poster}
        resizeMode={contentFit === "contain" ? "contain" : "cover"}
        style={[styles.fill, posterStyle]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  slot: { width: "100%", overflow: "hidden" },
  // Explicit size: an Image with only absoluteFill keeps its intrinsic pixel size on iOS.
  fill: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
});
