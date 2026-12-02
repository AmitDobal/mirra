import type { Flame } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { color } from "@/theme/tokens";
import { sx } from "@/theme/sx";
import { usePressScale } from "@/ui/motion";

/** s63 HUD building blocks (split from LiveWorkoutScreen for the 300-line cap). */
export const formatClock = (sec: number) => {
  const m = Math.floor(sec / 60)
    .toString()
    .padStart(2, "0");
  const s = Math.floor(sec % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${s}`;
};

/** 40 pt round header button (close / pause), 44 pt touch target. */
export const RoundButton = ({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
}) => {
  const press = usePressScale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      hitSlop={4}
    >
      <Animated.View
        style={[
          sx(
            "h-10 w-10 items-center justify-center rounded-full border border-surface-container-high bg-surface-container-low",
          ),
          press.style,
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
};

/** Time / kcal pill. */
export const HudChip = ({ Icon, value, tint }: { Icon: typeof Flame; value: string; tint?: string }) => (
  <View
    style={sx(
      "flex-row items-center gap-1.5 rounded-full border border-surface-container-high bg-surface-container-low px-3 py-1.5",
    )}
  >
    <Icon size={14} color={tint ?? color.onSurfaceVariant} />
    <Text style={[sx("font-label text-label-md text-on-surface"), { fontVariant: ["tabular-nums"] }]}>{value}</Text>
  </View>
);

/** Exercise n of N: one lime segment per exercise reached. */
export const ExerciseSegments = ({ total, current }: { total: number; current: number }) => (
  <View style={sx("flex-row items-center gap-1.5")} accessibilityLabel={`Exercise ${current} of ${total}`}>
    {Array.from({ length: Math.max(1, total) }, (_, i) => (
      <View
        key={i}
        style={sx(`h-1 w-5 rounded-full ${i < current ? "bg-primary-fixed" : "bg-surface-container-high"}`)}
      />
    ))}
  </View>
);

/** Icon over a one-word label (Swap / Skip / Finish). */
export const ActionIcon = ({
  Icon,
  label,
  accessibilityLabel,
  onPress,
  disabled,
}: {
  Icon: typeof Flame;
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
    accessibilityState={{ disabled: Boolean(disabled) }}
    disabled={disabled}
    onPress={onPress}
    hitSlop={8}
    style={({ pressed }) => [
      sx("min-h-11 min-w-16 items-center justify-center gap-1 px-space-sm"),
      { opacity: disabled ? 0.4 : pressed ? 0.6 : 1 },
    ]}
  >
    <Icon size={20} color={color.onSurfaceVariant} />
    <Text style={sx("font-label text-label-md text-on-surface-variant")}>{label}</Text>
  </Pressable>
);
