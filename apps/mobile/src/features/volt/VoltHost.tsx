import { useEffect, useState } from "react";
import { AppState, StyleSheet, useWindowDimensions } from "react-native";
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

import { Volt } from "./Volt";
import { VOLT_SIZES } from "./volt-geometry";
import { voltSpot } from "./volt-layout";
import { VOLT_SPEC } from "./volt-spec";
import { useVoltStore } from "./volt-store";

const MOVE_MS = 320;
const FADE_MS = 180;
const [e1, e2, e3, e4] = VOLT_SPEC.eases.expoOut;
// Reduced motion is handled here (instant moves), so Reanimated must not second-guess it.
const MOVE = { duration: MOVE_MS, easing: Easing.bezier(e1, e2, e3, e4), reduceMotion: ReduceMotion.Never };
/** Default quiz spot top below the v3 header (Stitch s03c); AMI-195 passes the measured value. */
const QUIZ_TOP_BELOW_INSET = 120;

type VoltHostProps = {
  /** Header bottom + 20 pt, in window pt. */
  readonly quizTop?: number;
  /** Force reduced motion (dev preview). */
  readonly reducedMotion?: boolean;
};

/**
 * The one persistent Volt (arch §4.3). Mount above the onboarding Stack so native
 * slides move the content while Volt stays put; moves 320 ms between spots.
 * Driven by `useVoltStore` (`volt.react`, `volt.lookAt`, `volt.setSlot`, `useVoltScene`).
 */
export const VoltHost = ({ quizTop, reducedMotion }: VoltHostProps) => {
  const { state, goal, trigger, look, slot, centerTop } = useVoltStore();
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const osReduced = useReducedMotion();
  const reduced = reducedMotion ?? osReduced;
  const [active, setActive] = useState(AppState.currentState === "active");

  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => setActive(s === "active"));
    return () => sub.remove();
  }, []);

  const spot = voltSpot({
    slot: slot === "hidden" ? "quiz" : slot,
    window,
    quizTop: quizTop ?? insets.top + QUIZ_TOP_BELOW_INSET,
    centerTop,
  });
  const x = useSharedValue(spot.x);
  const y = useSharedValue(spot.y);
  const s = useSharedValue(spot.scale);
  const shown = useSharedValue(slot === "hidden" ? 0 : 1);

  useEffect(() => {
    const go = (v: number) => (reduced ? v : withTiming(v, MOVE));
    x.value = go(spot.x);
    y.value = go(spot.y);
    s.value = go(spot.scale);
  }, [spot.x, spot.y, spot.scale, reduced, x, y, s]);

  useEffect(() => {
    const to = slot === "hidden" ? 0 : 1;
    shown.value = reduced ? to : withTiming(to, { duration: FADE_MS, reduceMotion: ReduceMotion.Never });
  }, [slot, reduced, shown]);

  const style = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: s.value }],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.host, { width: spot.box, height: spot.box }, style]}>
      <Volt
        state={state}
        goal={goal}
        trigger={trigger}
        look={look}
        size={VOLT_SIZES.lg}
        reducedMotion={reduced}
        paused={!active || slot === "hidden"}
      />
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  host: { position: "absolute", left: 0, top: 0 },
});
