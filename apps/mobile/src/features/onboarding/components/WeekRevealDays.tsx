import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

import { color, font, radius, type } from "@/theme/tokens";

import type { WeekPill } from "../week-reveal-view";

const OUT = { easing: Easing.out(Easing.exp), reduceMotion: ReduceMotion.Never };

type PillProps = {
  readonly day: WeekPill;
  /** Fill start in ms; null = already filled (reduced motion). */
  readonly delay: number | null;
  readonly durationMs: number;
};

const Label = ({ day, lift }: { readonly day: WeekPill; readonly lift: boolean }) => (
  <>
    <Text style={[styles.letter, lift ? styles.onLime : styles.onRest]}>{day.letter}</Text>
    <Text style={[styles.tag, lift ? styles.onLime : styles.onRest]}>{day.tag.toUpperCase()}</Text>
  </>
);

/** One S12c day pill (44 × 64). Lift days fill lime in place; rest days stay outlined. */
const DayPill = ({ day, delay, durationMs }: PillProps) => {
  const fill = useSharedValue(delay === null ? 1 : 0);

  useEffect(() => {
    if (delay === null) {
      fill.value = 1;
      return;
    }
    fill.value = 0;
    fill.value = withDelay(delay, withTiming(1, { duration: durationMs, ...OUT }));
  }, [delay, durationMs, fill]);

  const base = useAnimatedStyle(() => ({ opacity: 0.4 + 0.6 * fill.value }));
  const lime = useAnimatedStyle(() => ({ opacity: fill.value, transform: [{ scale: 0.88 + 0.12 * fill.value }] }));

  return (
    <View
      accessible
      accessibilityLabel={`${day.letter}, ${day.tag}`}
      style={styles.slot}
    >
      <Animated.View style={[styles.pill, styles.rest, base]}>
        <Label day={day} lift={false} />
      </Animated.View>
      {day.lift ? (
        <Animated.View style={[styles.pill, styles.lime, styles.overlay, lime]}>
          <Label day={day} lift />
        </Animated.View>
      ) : null}
    </View>
  );
};

type Props = {
  readonly days: readonly WeekPill[];
  /** Per-day fill delays (reveal plan), or null for the static final state. */
  readonly delays: readonly number[] | null;
  readonly durationMs: number;
};

/** S12c 7-day strip: pills fill in 40 ms steps on arrival (AMI-191). */
export const WeekRevealDays = ({ days, delays, durationMs }: Props) => (
  <View style={styles.row}>
    {days.map((d, i) => (
      <DayPill key={`${d.letter}${i}`} day={d} delay={delays?.[i] ?? null} durationMs={durationMs} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  slot: { width: 44, height: 64 },
  pill: { width: 44, height: 64, borderRadius: radius.full, alignItems: "center", justifyContent: "center" },
  overlay: { position: "absolute", left: 0, top: 0 },
  rest: { backgroundColor: color.surfaceContainerLow, borderWidth: 1, borderColor: color.surfaceContainerHigh },
  lime: { backgroundColor: color.primaryFixed },
  letter: { fontFamily: font.label, fontSize: type.labelLg.size, lineHeight: type.labelLg.line },
  tag: {
    marginTop: 2,
    fontFamily: font.labelBold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 10 * type.labelCaps.tracking,
  },
  onLime: { color: color.onPrimaryFixed },
  onRest: { color: color.onSurfaceVariant },
});
