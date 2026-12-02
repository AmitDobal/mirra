import { Moon, User } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, withTiming } from "react-native-reanimated";

import { CHECKIN } from "@/content/checkin";
import { haptics } from "@/lib/haptics";
import { color, font, radius, type } from "@/theme/tokens";
import { useReducedMotion, useSelectSpring } from "@/ui/motion";

import { BackIcon, BatteryIcon, LegsIcon } from "./checkin-icons";
import {
  BODY_AREAS,
  ENERGY_LEVELS,
  SLEEPS,
  SORENESS_LEVELS,
  type BodyArea,
  type Energy,
  type Sleep,
  type Soreness,
} from "./checkin-logic";

type TapProps = {
  readonly selected: boolean;
  readonly label: string;
  readonly onPress: () => void;
  readonly style: StyleProp<ViewStyle>;
  readonly outer?: StyleProp<ViewStyle>;
  readonly disabled?: boolean;
  readonly role?: "radio" | "checkbox";
  readonly children: ReactNode;
};

/** One answer: selection spring (0.94 → 1) + select haptic when it becomes the pick. */
const Tap = ({ selected, label, onPress, style, outer, disabled, role = "radio", children }: TapProps) => {
  const spring = useSelectSpring(selected);
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={role === "radio" ? { selected, disabled } : { checked: selected, disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      style={outer}
    >
      <Animated.View style={[style, spring]}>{children}</Animated.View>
    </Pressable>
  );
};

/** ENERGY: five battery tiles, the pick lime with a dark icon. */
export const EnergyTiles = ({ value, onChange }: { value: Energy; onChange: (e: Energy) => void }) => (
  <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={CHECKIN.energy}>
    {ENERGY_LEVELS.map((n) => {
      const on = n === value;
      return (
        <Tap
          key={n}
          selected={on}
          label={CHECKIN.energyA11y(n)}
          onPress={() => onChange(n)}
          outer={styles.flex}
          style={[styles.energy, on ? styles.lime : styles.off]}
        >
          <BatteryIcon level={n} color={on ? color.onPrimaryFixed : color.onSurfaceVariant} />
        </Tap>
      );
    })}
  </View>
);

const STARS: Record<Sleep, string> = { poor: "★", ok: "★★", great: "★★★" };

/** SLEEP: three moon tiles (1–3 stars + word), the pick lavender. */
export const SleepTiles = ({ value, onChange }: { value: Sleep; onChange: (s: Sleep) => void }) => (
  <View style={[styles.row, styles.sleepGap]} accessibilityRole="radiogroup" accessibilityLabel={CHECKIN.sleep}>
    {SLEEPS.map((id) => {
      const on = id === value;
      const ink = on ? color.onSecondaryFixed : color.onSurfaceVariant;
      return (
        <Tap
          key={id}
          selected={on}
          label={CHECKIN.sleepOptions[id]}
          onPress={() => onChange(id)}
          outer={styles.flex}
          style={[styles.sleep, on ? styles.lavender : styles.off]}
        >
          <View style={styles.moonRow}>
            <Moon size={16} color={ink} strokeWidth={2} />
            <Text style={[styles.stars, { color: ink }]}>{STARS[id]}</Text>
          </View>
          <Text style={[styles.tileText, on && styles.onLavender]}>{CHECKIN.sleepOptions[id]}</Text>
        </Tap>
      );
    })}
  </View>
);

/** SORE?: None / Some / Very chips, the pick lime. */
export const SoreChips = ({ value, onChange }: { value: Soreness; onChange: (s: Soreness) => void }) => (
  <View style={styles.chipRow} accessibilityRole="radiogroup" accessibilityLabel={CHECKIN.sore}>
    {SORENESS_LEVELS.map((id) => {
      const on = id === value;
      return (
        <Tap
          key={id}
          selected={on}
          label={CHECKIN.soreOptions[id]}
          onPress={() => onChange(id)}
          style={[styles.chip, on && styles.lime]}
        >
          <Text style={[styles.chipText, on && styles.onLime]}>{CHECKIN.soreOptions[id]}</Text>
        </Tap>
      );
    })}
  </View>
);

const AREA_ICON: Record<BodyArea, (p: { color: string; size?: number }) => ReactNode> = {
  shoulders: ({ color: c }) => <User size={14} color={c} strokeWidth={2} />,
  legs: LegsIcon,
  back: BackIcon,
};

type AreaProps = {
  readonly selected: readonly BodyArea[];
  readonly onToggle: (a: BodyArea) => void;
  /** Soreness is None: chips stay in place (no layout jump) but dim and ignore taps. */
  readonly enabled: boolean;
};

/** Body-part chips with tiny icons; a pick gets a lime ring and lime icon. */
export const AreaChips = ({ selected, onToggle, enabled }: AreaProps) => {
  const reduced = useReducedMotion();
  const fade = useAnimatedStyle(() => ({
    opacity: reduced ? (enabled ? 1 : 0.35) : withTiming(enabled ? 1 : 0.35, { duration: 160 }),
  }));
  return (
    <Animated.View style={[styles.chipRow, fade]} pointerEvents={enabled ? "auto" : "none"}>
      {BODY_AREAS.map((a) => {
        const on = enabled && selected.includes(a);
        const Icon = AREA_ICON[a];
        return (
          <Tap
            key={a}
            role="checkbox"
            selected={on}
            disabled={!enabled}
            label={CHECKIN.areas[a]}
            onPress={() => onToggle(a)}
            style={[styles.chip, styles.area, on && styles.ring]}
          >
            <Icon color={on ? color.primaryFixed : color.onSurfaceVariant} />
            <Text style={styles.chipText}>{CHECKIN.areas[a]}</Text>
          </Tap>
        );
      })}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 8 },
  sleepGap: { gap: 10 },
  flex: { flex: 1 },
  energy: { height: 56, borderRadius: radius.DEFAULT, alignItems: "center", justifyContent: "center" },
  sleep: { height: 64, borderRadius: radius.DEFAULT, alignItems: "center", justifyContent: "center", gap: 4 },
  off: { backgroundColor: color.surfaceContainerLow, borderWidth: 1, borderColor: color.surfaceContainerHigh },
  lime: { backgroundColor: color.primaryFixed, borderColor: color.primaryFixed },
  lavender: { backgroundColor: color.secondary },
  moonRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  stars: { fontSize: 8, lineHeight: 10, letterSpacing: -0.5 },
  tileText: { fontFamily: font.label, fontSize: type.labelMd.size, lineHeight: type.labelMd.line, color: color.onSurface },
  onLavender: { color: color.onSecondaryFixed },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    height: 32,
    paddingHorizontal: 16,
    borderRadius: radius.full,
    backgroundColor: color.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  area: { paddingHorizontal: 12, gap: 6 },
  ring: { borderColor: color.primaryFixed },
  chipText: { fontFamily: font.label, fontSize: type.labelMd.size, lineHeight: type.labelMd.line, color: color.onSurface },
  onLime: { color: color.onPrimaryFixed },
});
