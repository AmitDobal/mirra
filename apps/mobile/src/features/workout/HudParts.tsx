import type { Flame } from "lucide-react-native";
import { memo, useEffect, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { grid, layout, radii, tone } from "@/theme/r5";
import { Txt } from "@/ui/kit";
import { usePressScale } from "@/ui/motion";

import { formatClock } from "./live-model";
import { useWorkoutStore } from "./workout-store";

export { formatClock };

/** 44 pt round header button (pause / resume). */
export const RoundButton = ({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) => {
  const press = usePressScale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
    >
      <Animated.View style={[styles.round, press.style]}>{children}</Animated.View>
    </Pressable>
  );
};

/**
 * Elapsed time and energy as one quiet line. Owns its own 1 s tick, so the clock redraws
 * this text only and never the steppers or the set row (no re-render storm mid-set).
 */
export const SessionClock = memo(() => {
  const startedAt = useWorkoutStore((s) => s.startedAt);
  const paused = useWorkoutStore((s) => s.paused);
  const finished = useWorkoutStore((s) => s.finished);
  const kcal = useWorkoutStore((s) => s.kcal);
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!startedAt || paused || finished) return;
    const id = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [startedAt, paused, finished]);
  const clock = formatClock(useWorkoutStore.getState().elapsedSec());
  return (
    <Txt role="bodySm" ink="muted" style={styles.tabular}>
      {kcal > 0 ? `${clock} · ${kcal} kcal` : clock}
    </Txt>
  );
});
SessionClock.displayName = "SessionClock";

type ActionProps = {
  readonly Icon: typeof Flame;
  readonly label: string;
  readonly accessibilityLabel: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
};

/** Icon over a one-word label (Swap / Skip / Finish). Each is a third of the row, 48 pt tall. */
export const ActionIcon = memo(({ Icon, label, accessibilityLabel, onPress, disabled }: ActionProps) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
    accessibilityState={{ disabled: Boolean(disabled) }}
    disabled={disabled}
    onPress={onPress}
    style={({ pressed }) => [styles.action, disabled ? styles.off : pressed ? styles.dim : null]}
  >
    <Icon size={20} color={tone.textMuted} />
    <Txt role="bodySm" ink="muted">
      {label}
    </Txt>
  </Pressable>
));
ActionIcon.displayName = "ActionIcon";

const styles = StyleSheet.create({
  round: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  tabular: { fontVariant: ["tabular-nums"] },
  action: { flex: 1, minHeight: layout.control, alignItems: "center", justifyContent: "center", gap: grid.x1 },
  off: { opacity: 0.4 },
  dim: { opacity: 0.6 },
});
