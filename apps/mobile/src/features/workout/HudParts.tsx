import type { Flame } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { color } from "@/theme/tokens";
import { sx } from "@/theme/sx";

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

/** Time / kcal pill. */
export const HudChip = ({ Icon, value }: { Icon: typeof Flame; value: string }) => (
  <View
    style={sx(
      "flex-row items-center gap-space-sm rounded-full border border-surface-container-high bg-surface-container-low px-space-md py-space-sm",
    )}
  >
    <Icon size={16} color={color.onSurfaceVariant} />
    <Text style={sx("font-label-bold text-label-lg text-on-surface")}>{value}</Text>
  </View>
);

/** Exercise n of N: one lime segment per exercise reached. */
export const ExerciseSegments = ({ total, current }: { total: number; current: number }) => (
  <View
    style={sx("flex-row items-center gap-1.5")}
    accessibilityLabel={`Exercise ${current} of ${total}`}
  >
    {Array.from({ length: Math.max(1, total) }, (_, i) => (
      <View
        key={i}
        style={sx(
          `h-1 w-6 rounded-full ${i < current ? "bg-primary-fixed" : "bg-surface-container-highest"}`,
        )}
      />
    ))}
  </View>
);

/** Icon over a one-word label (Swap / Skip / Finish). */
export const ActionIcon = ({
  Icon,
  label,
  onPress,
}: {
  Icon: typeof Flame;
  label: string;
  onPress: () => void;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    hitSlop={8}
    style={sx("min-h-11 items-center justify-center gap-1 px-space-md")}
  >
    <Icon size={22} color={color.onSurface} />
    <Text style={sx("font-label text-label-md text-on-surface")}>{label}</Text>
  </Pressable>
);
