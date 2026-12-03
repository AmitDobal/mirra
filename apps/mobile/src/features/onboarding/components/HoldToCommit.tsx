import { Fingerprint } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
} from "react-native";
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { success } from "@/lib/haptics";
import { grid, radii, tone } from "@/theme/r5";
import { Txt } from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";

export const HOLD_MS = 1200;
const HEIGHT = 64;

type Props = {
  readonly label: string;
  readonly accessibilityLabel: string;
  readonly accessibilityHint: string;
  readonly onCommit: () => void;
  /** Ignore presses (commit beat in progress). */
  readonly disabled?: boolean;
};

const Face = ({ label, ink }: { readonly label: string; readonly ink: string }) => (
  <View style={styles.face}>
    <Fingerprint size={20} color={ink} />
    <Txt role="button" color={ink}>
      {label}
    </Txt>
  </View>
);

/**
 * Hold to commit: a 64 pt pill with a lime outline. While held, a lime layer wipes in from the
 * left over 1.2 s and the label turns ink where the lime covers it; success haptic on
 * completion. The wipe is two opposite translateX transforms (no width animation). Screen
 * readers get a plain "activate" action (arch §7).
 */
export const HoldToCommit = ({ label, accessibilityLabel, accessibilityHint, onCommit, disabled = false }: Props) => {
  const progress = useSharedValue(0);
  const [width, setWidth] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const done = useRef(false);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const complete = () => {
    if (done.current || disabled) return;
    done.current = true;
    success();
    onCommit();
    // Re-arm for Back from auth (the screen stays mounted under the pushed route).
    timer.current = setTimeout(() => {
      done.current = false;
      progress.value = 0;
    }, 1000);
  };

  const handlePressIn = () => {
    if (done.current || disabled) return;
    progress.value = withTiming(1, { duration: HOLD_MS });
    timer.current = setTimeout(complete, HOLD_MS);
  };

  const handlePressOut = () => {
    if (done.current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    cancelAnimation(progress);
    progress.value = withTiming(0, { duration: DUR.quick });
  };

  const handleA11yAction = (e: AccessibilityActionEvent) => {
    if (e.nativeEvent.actionName === "activate") complete();
  };

  // The lime layer slides in; its content slides the other way, so the ink label stays put.
  const wipe = useAnimatedStyle(() => ({ transform: [{ translateX: (progress.value - 1) * width }] }));
  const hold = useAnimatedStyle(() => ({ transform: [{ translateX: (1 - progress.value) * width }] }));
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      accessibilityActions={[{ name: "activate" }]}
      onAccessibilityAction={handleA11yAction}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onLayout={onLayout}
      style={styles.pill}
    >
      <Face label={label} ink={tone.accent} />
      {width > 0 ? (
        <Animated.View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.layer, styles.lime, wipe]}
        >
          <Animated.View style={[styles.layer, hold]}>
            <Face label={label} ink={tone.onAccent} />
          </Animated.View>
        </Animated.View>
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  pill: {
    alignSelf: "stretch",
    height: HEIGHT,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: tone.accent,
    overflow: "hidden",
    backgroundColor: tone.card,
  },
  layer: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, overflow: "hidden" },
  lime: { backgroundColor: tone.accent },
  face: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: grid.x2 },
});
