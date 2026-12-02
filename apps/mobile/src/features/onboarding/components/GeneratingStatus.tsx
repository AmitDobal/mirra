import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { brandChrome, brandCopy } from "@/content/onboarding-v3/brand";
import { color, font, radius, space, type } from "@/theme/tokens";

import type { GenProgress } from "../motion/generating-progress";

type GeneratingStatusProps = {
  /** Goal-specific status for the current job phase (≤6 words). */
  readonly line: string;
  readonly progress: GenProgress;
  readonly reducedMotion: boolean;
};

const LINE_IN_MS = 320;
const BAR_MS = 400;
/** Stitch s11c: 200 pt × 6 pt pill track. */
const TRACK_W = 200;

/** S11c: "Building your week", the live lime status line, and the progress pill. */
export const GeneratingStatus = ({ line, progress, reducedMotion }: GeneratingStatusProps) => {
  const fill = useSharedValue(progress.percent);
  const lineOpacity = useSharedValue(1);

  // Fade the new line in on the UI thread; the text itself swaps instantly, so a busy
  // thread can only delay the fade, never leave the line blank.
  useEffect(() => {
    if (reducedMotion) return;
    lineOpacity.value = withSequence(
      withTiming(0.15, { duration: 0 }),
      withTiming(1, { duration: LINE_IN_MS, easing: Easing.out(Easing.cubic) }),
    );
  }, [line, lineOpacity, reducedMotion]);

  useEffect(() => {
    fill.value = reducedMotion
      ? progress.percent
      : withTiming(progress.percent, { duration: BAR_MS, easing: Easing.out(Easing.cubic) });
  }, [fill, progress.percent, reducedMotion]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.value}%` }));
  const lineStyle = useAnimatedStyle(() => ({ opacity: lineOpacity.value }));

  return (
    <View style={styles.root}>
      <Text style={styles.title} accessibilityRole="header">
        {brandCopy.generating.bubble}
      </Text>
      <Animated.Text style={[styles.status, lineStyle]} numberOfLines={1} accessibilityLiveRegion="polite">
        {line}
      </Animated.Text>
      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityLabel={brandChrome.generating.progressLabel}
        accessibilityValue={{ min: 0, max: 100, now: progress.percent }}
      >
        <Animated.View style={[styles.fill, fillStyle]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { alignItems: "center" },
  title: {
    marginTop: 32,
    textAlign: "center",
    fontFamily: font.headlineSemi,
    fontSize: type.headlineMd.size,
    lineHeight: type.headlineMd.line,
    letterSpacing: type.headlineMd.tracking * type.headlineMd.size,
    color: color.onSurface,
  },
  status: {
    marginTop: space.sm,
    textAlign: "center",
    fontFamily: font.bodyMedium,
    fontSize: type.bodyMd.size,
    lineHeight: type.bodyMd.line,
    color: color.primaryFixed,
  },
  track: {
    marginTop: space.lg + 4,
    width: TRACK_W,
    height: 6,
    borderRadius: radius.full,
    overflow: "hidden",
    backgroundColor: color.surfaceContainerHighest,
  },
  fill: {
    height: "100%",
    borderRadius: radius.full,
    backgroundColor: color.primaryFixed,
  },
});
