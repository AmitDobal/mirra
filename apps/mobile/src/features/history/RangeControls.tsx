import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { HISTORY } from "@/content/history";
import type { HistoryRange } from "@/lib/api";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Chip, Tag, Txt } from "@/ui/kit";
import { useDigitRoll } from "@/ui/motion/micro";

const RANGES: readonly HistoryRange[] = ["day", "week", "month"];

type SegmentedProps = {
  readonly value: HistoryRange;
  readonly onChange: (range: HistoryRange) => void;
};

/** Day / Week / Month: three equal chips; the picked one is lime and springs once. */
export const RangeSegmented = ({ value, onChange }: SegmentedProps) => (
  <View accessibilityRole="tablist" style={styles.ranges}>
    {RANGES.map((id) => (
      <View key={id} style={styles.flex}>
        <Chip
          label={HISTORY.ranges[id]}
          accessibilityLabel={`${HISTORY.ranges[id]} history`}
          selected={id === value}
          onPress={() => onChange(id)}
        />
      </View>
    ))}
  </View>
);

type NavButtonProps = {
  readonly dir: "prev" | "next";
  readonly disabled?: boolean;
  readonly onPress: () => void;
};

const NavButton = ({ dir, disabled = false, onPress }: NavButtonProps) => {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={dir === "prev" ? "Previous period" : "Next period"}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.nav, disabled ? styles.dim : null, pressed ? styles.pressed : null]}
    >
      <Icon size={20} color={tone.text} />
    </Pressable>
  );
};

type NavProps = {
  readonly label: string;
  readonly canGoForward: boolean;
  /** SQLite rollup on screen (offline or before the network answers). */
  readonly offline: boolean;
  readonly onPrev: () => void;
  readonly onNext: () => void;
};

/** `‹  Dec 3 – Dec 9  ›` stepper; Next is disabled at today. The dates roll on change. */
export const WindowNav = ({ label, canGoForward, offline, onPrev, onNext }: NavProps) => {
  const roll = useDigitRoll(label);
  return (
    <View style={styles.window}>
      <NavButton dir="prev" onPress={onPrev} />
      <View style={styles.label}>
        <Animated.View style={roll}>
          <Txt role="subhead" numberOfLines={1} fit>
            {label}
          </Txt>
        </Animated.View>
        {offline ? <Tag label={HISTORY.offline} /> : null}
      </View>
      <NavButton dir="next" disabled={!canGoForward} onPress={onNext} />
    </View>
  );
};

const styles = StyleSheet.create({
  ranges: { flexDirection: "row", gap: grid.x2 },
  flex: { flex: 1 },
  window: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  label: { minWidth: 0, flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: grid.x2 },
  nav: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  dim: { opacity: 0.4 },
  pressed: { opacity: 0.7 },
});
