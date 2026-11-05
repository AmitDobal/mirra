import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { onboardingMotionCopy } from "@/content/onboarding-motion";
import { color, font, radius, space, type } from "@/theme/tokens";

import { GEN_STEPS, type GenProgress } from "../motion/generating-progress";

type GeneratingStatusProps = {
  readonly line: string;
  readonly progress: GenProgress;
  readonly reducedMotion: boolean;
};

const LINE_IN_MS = 320;
const BAR_MS = 400;

/** S11b: headline, live status line (goal copy), STEP n OF 4 + percent bar. */
export const GeneratingStatus = ({ line, progress, reducedMotion }: GeneratingStatusProps) => {
  const c = onboardingMotionCopy.generating;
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
    <View>
      <Text style={styles.title} accessibilityRole="header">
        {c.title}
      </Text>
      <View style={styles.statusRow} accessibilityLiveRegion="polite">
        <View style={styles.dot} />
        <Animated.Text style={[styles.statusText, lineStyle]} numberOfLines={1}>
          {line}
        </Animated.Text>
      </View>
      <View style={styles.progressHead}>
        <Text style={styles.step}>{c.step(progress.step, GEN_STEPS)}</Text>
        <Text style={styles.percent}>{c.percent(progress.percent)}</Text>
      </View>
      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: progress.percent }}
      >
        <Animated.View style={[styles.fill, fillStyle]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  title: {
    marginTop: space.lg + 4,
    textAlign: "center",
    fontFamily: font.headline,
    fontSize: type.headlineLg.size,
    lineHeight: type.headlineLg.line,
    color: color.onSurface,
  },
  statusRow: {
    marginTop: space.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: radius.full,
    backgroundColor: color.primaryContainer,
  },
  statusText: {
    fontFamily: font.body,
    fontSize: type.bodyMd.size,
    lineHeight: type.bodyMd.line,
    color: color.onSurfaceVariant,
  },
  progressHead: {
    marginTop: space.lg + 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  step: {
    fontFamily: font.labelBold,
    fontSize: type.labelCaps.size,
    lineHeight: type.labelCaps.line,
    letterSpacing: 0.05 * type.labelCaps.size,
    color: color.onSurfaceVariant,
  },
  percent: {
    fontFamily: font.label,
    fontSize: type.labelMd.size,
    lineHeight: type.labelMd.line,
    letterSpacing: type.labelMd.tracking * type.labelMd.size,
    color: color.onSurface,
  },
  track: {
    marginTop: space.sm,
    height: 6,
    borderRadius: radius.full,
    overflow: "hidden",
    backgroundColor: color.surfaceContainerHighest,
  },
  fill: {
    height: "100%",
    borderRadius: radius.full,
    backgroundColor: color.primaryContainer,
  },
});
