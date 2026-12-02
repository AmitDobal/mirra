import { ArrowRight, Check, Moon } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { CHECKIN_RESULT } from "@/content/checkin";
import { exercisePhoto } from "@/features/today/exercise-photo";
import { haptics } from "@/lib/haptics";
import { color, font, radius, space, type } from "@/theme/tokens";
import { useCheckPop, useDigitRoll, useSelectSpring } from "@/ui/motion";
import { PhotoThumb } from "@/ui/visual";

import { BatteryChipIcon } from "./checkin-icons";
import type { AdjustMode, WorkoutDiff } from "./checkin-logic";
import { MODE_ORDER, modeLabel, type StatusChip } from "./result-model";

const ChipIcon = ({ id }: { id: StatusChip["id"] }) => {
  if (id === "energy") return <BatteryChipIcon color={color.onSurfaceVariant} />;
  if (id === "sleep") return <Moon size={12} color={color.onSurfaceVariant} strokeWidth={2} />;
  return <View style={styles.dot} />;
};

/** Status chips under the Volt row; a lime check chip marks an auto-applied change. */
export const StatusChips = ({ chips, auto }: { chips: readonly StatusChip[]; auto: boolean }) => {
  const pop = useCheckPop(auto);
  return (
    <View style={styles.chipRow}>
      {chips.map((c) => (
        <View key={c.id} style={styles.chip} accessible accessibilityLabel={c.a11y}>
          <ChipIcon id={c.id} />
          <Text style={styles.chipText}>{c.text}</Text>
        </View>
      ))}
      {auto ? (
        <Animated.View style={[styles.chip, styles.autoChip, pop]} accessible accessibilityLabel={CHECKIN_RESULT.autoA11y}>
          <Check size={14} color={color.primaryFixed} strokeWidth={2.5} />
        </Animated.View>
      ) : null}
    </View>
  );
};

/** Before → after session: struck old minutes, lime new minutes (digit roll on a new pick). */
export const ChangeCard = ({ diff }: { diff: WorkoutDiff }) => {
  const roll = useDigitRoll(diff.afterMin);
  const changed = diff.afterMin !== diff.beforeMin;
  return (
    <View
      style={styles.card}
      accessible
      accessibilityLabel={CHECKIN_RESULT.changeA11y(diff.title, diff.beforeMin, diff.afterMin)}
    >
      <View style={styles.titleRow}>
        <PhotoThumb source={exercisePhoto(diff.title, 0)} size={48} shape="tile" />
        <Text style={styles.title} numberOfLines={1}>
          {diff.title}
        </Text>
      </View>
      <View style={styles.strip}>
        <View style={styles.before}>
          <View style={styles.baseline}>
            <Text style={[styles.beforeNum, changed && styles.struck]}>{diff.beforeMin}</Text>
            <Text style={styles.beforeUnit}>{CHECKIN_RESULT.min}</Text>
          </View>
        </View>
        <ArrowRight size={16} color={color.outline} strokeWidth={2} />
        <View style={styles.after}>
          <Animated.View style={[styles.baseline, roll]}>
            <Text style={styles.afterNum}>{diff.afterMin}</Text>
            <Text style={styles.afterUnit}>{CHECKIN_RESULT.min}</Text>
          </Animated.View>
        </View>
      </View>
    </View>
  );
};

const Pill = ({ id, on, shortMin, onPick }: { id: AdjustMode; on: boolean; shortMin: number; onPick: () => void }) => {
  const spring = useSelectSpring(on);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: on }}
      accessibilityLabel={modeLabel(id, shortMin)}
      onPress={onPick}
      style={styles.flex}
    >
      <Animated.View style={[styles.pill, on && styles.pillOn, spring]}>
        <Text numberOfLines={1} style={[styles.pillText, on && styles.pillTextOn]}>
          {modeLabel(id, shortMin)}
        </Text>
      </Animated.View>
    </Pressable>
  );
};

/** Lighter · Keep plan · 20 min; the pick is lime. */
export const ModePills = ({ mode, shortMin, onChange }: { mode: AdjustMode; shortMin: number; onChange: (m: AdjustMode) => void }) => (
  <View style={styles.pills} accessibilityRole="radiogroup" accessibilityLabel={CHECKIN_RESULT.plansA11y}>
    {MODE_ORDER.map((id) => (
      <Pill
        key={id}
        id={id}
        on={id === mode}
        shortMin={shortMin}
        onPick={() => {
          if (id !== mode) haptics.select();
          onChange(id);
        }}
      />
    ))}
  </View>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 30,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    backgroundColor: color.surfaceContainerLow,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
  },
  autoChip: { paddingHorizontal: 9, borderColor: color.primaryFixed },
  chipText: { fontFamily: font.label, fontSize: type.labelMd.size, lineHeight: type.labelMd.line, color: color.onSurfaceVariant },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.secondary },
  card: {
    padding: space.lg,
    gap: space.md,
    borderRadius: radius.md,
    backgroundColor: color.surfaceContainerLow,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  title: { flexShrink: 1, fontFamily: font.headline, fontSize: 16, lineHeight: 22, color: color.onSurface },
  strip: { flexDirection: "row", alignItems: "center", gap: 10 },
  before: {
    flex: 1,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: color.surfaceContainer,
  },
  beforeNum: { fontFamily: font.headline, fontSize: 20, lineHeight: 26, color: color.outline },
  struck: { textDecorationLine: "line-through" },
  beforeUnit: { fontFamily: font.label, fontSize: 14, color: color.outline },
  after: {
    flex: 1,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.DEFAULT,
    backgroundColor: color.primaryFixed,
  },
  baseline: { flexDirection: "row", alignItems: "baseline", gap: 4 },
  afterNum: { fontFamily: font.headline, fontSize: 24, lineHeight: 30, color: color.onPrimaryFixed },
  afterUnit: { fontFamily: font.labelBold, fontSize: 14, color: color.onPrimaryFixed },
  pills: { flexDirection: "row", gap: space.sm },
  pill: {
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: radius.full,
    backgroundColor: color.surfaceContainerLow,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
  },
  pillOn: { backgroundColor: color.primaryFixed, borderColor: color.primaryFixed },
  pillText: { fontFamily: font.label, fontSize: type.labelLg.size, color: color.onSurface },
  pillTextOn: { fontFamily: font.labelBold, color: color.onPrimaryFixed },
});
