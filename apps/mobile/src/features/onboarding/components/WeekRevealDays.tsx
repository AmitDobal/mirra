import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

import { layout, radii, tone } from "@/theme/r5";
import { Txt } from "@/ui/kit";

import type { WeekPill } from "../week-reveal-view";

const OUT = { easing: Easing.out(Easing.exp), reduceMotion: ReduceMotion.Never };

type PillProps = {
  readonly day: WeekPill;
  /** Fill start in ms; null = already filled (reduced motion). */
  readonly delay: number | null;
  readonly durationMs: number;
};

/** One day disc (44 pt). Lift days fill lime in place; rest days stay dark. The tag is spoken, not drawn. */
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
    <View accessible accessibilityLabel={`${day.letter}, ${day.tag}`} style={styles.slot}>
      <Animated.View style={[styles.pill, styles.rest, base]}>
        <Txt role="subhead" ink="muted">
          {day.letter}
        </Txt>
      </Animated.View>
      {day.lift ? (
        <Animated.View style={[styles.pill, styles.lime, styles.overlay, lime]}>
          <Txt role="subhead" color={tone.onAccent}>
            {day.letter}
          </Txt>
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

/** 7-day strip: lift days fill lime in 40 ms steps on arrival (AMI-191). Opacity and scale only. */
export const WeekRevealDays = ({ days, delays, durationMs }: Props) => (
  <View style={styles.row}>
    {days.map((d, i) => (
      <DayPill key={`${d.letter}${i}`} day={d} delay={delays?.[i] ?? null} durationMs={durationMs} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  slot: { width: layout.tapMin, height: layout.tapMin },
  pill: {
    width: layout.tapMin,
    height: layout.tapMin,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  overlay: { position: "absolute", left: 0, top: 0 },
  rest: { backgroundColor: tone.card },
  lime: { backgroundColor: tone.accent },
});
