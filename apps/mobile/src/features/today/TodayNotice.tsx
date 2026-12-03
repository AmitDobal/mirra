import { X } from "lucide-react-native";
import { memo } from "react";
import { Pressable, StyleSheet } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { grid, layout, radii, tone } from "@/theme/r5";
import { Txt } from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

type Props = {
  readonly notice: string | null;
  readonly onDismiss: () => void;
};

/**
 * One-line status under the header (offline, swapped day, edit failed). Fades in 160 ms
 * (spec §7.3 Today); tap to dismiss. In normal flow, so it pushes content, never covers it.
 */
export const TodayNotice = memo(({ notice, onDismiss }: Props) => {
  const reduced = useReducedMotion();
  if (!notice) return null;
  return (
    <Animated.View entering={reduced ? undefined : FadeIn.duration(DUR.quick)}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${notice}. Dismiss`}
        onPress={onDismiss}
        style={styles.pill}
      >
        <Txt role="bodySm" ink="strong" numberOfLines={2} style={styles.text}>
          {notice}
        </Txt>
        <X size={16} color={tone.textMuted} />
      </Pressable>
    </Animated.View>
  );
});
TodayNotice.displayName = "TodayNotice";

const styles = StyleSheet.create({
  pill: {
    minHeight: layout.tapMin,
    flexDirection: "row",
    alignItems: "center",
    gap: grid.x2,
    borderRadius: radii.tile,
    paddingHorizontal: grid.x4,
    paddingVertical: grid.x2,
    backgroundColor: tone.cardRaised,
  },
  text: { minWidth: 0, flex: 1 },
});
