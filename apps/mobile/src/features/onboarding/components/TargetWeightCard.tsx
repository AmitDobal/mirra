import { Minus, Plus, RefreshCw } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { targetHoldCopy } from "@/content/onboarding-flow";
import { haptics } from "@/lib/haptics";
import { color, font, radius, space, type } from "@/theme/tokens";

import type { TargetDirection } from "../flow/flow-defaults";
import type { TargetPaceView } from "../goal-preview";
import type { PaceId, WeightUnit } from "../types";
import { TargetPaceCards } from "./TargetPaceCards";

type Props = {
  readonly direction: TargetDirection;
  readonly display: string;
  readonly unit: WeightUnit;
  readonly view: TargetPaceView;
  readonly pace: PaceId;
  readonly showPace: boolean;
  readonly showAggressive: boolean;
  readonly onStep: (dir: 1 | -1) => void;
  readonly onPace: (pace: PaceId) => void;
};

/** "about 1.5 kg" / "about 3 lb": the hold band from goal-timeline §1. */
const holdBand = (unit: WeightUnit) => (unit === "kg" ? "1.5 kg" : "3 lb");

/** Stitch S06b goal-weight card: stepper, current vs change, then pace (down/up) or hold note. */
export const TargetWeightCard = ({
  direction,
  display,
  unit,
  view,
  pace,
  showPace,
  showAggressive,
  onStep,
  onPace,
}: Props) => {
  const c = onboardingCopy.target;
  const hold = direction === "hold";
  const press = (dir: 1 | -1) => {
    haptics.select();
    onStep(dir);
  };
  const tag = view.overall ? c.overall(view.overall) : hold ? targetHoldCopy.holding : null;

  return (
    <View style={styles.card}>
      <Text style={styles.label}>{c.goalWeight}</Text>
      <View style={styles.stepper}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={c.decrease}
          onPress={() => press(-1)}
          style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
        >
          <Minus color={color.onSurface} size={20} />
        </Pressable>
        <Text style={styles.value}>
          {display}
          <Text style={hold ? styles.unitSmall : null}>{` ${unit}`}</Text>
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={c.increase}
          onPress={() => press(1)}
          style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
        >
          <Plus color={color.onSurface} size={20} />
        </Pressable>
      </View>
      <View style={styles.meta}>
        <Text style={styles.current}>{c.current(view.current)}</Text>
        {tag ? <Text style={styles.tag}>{tag}</Text> : null}
      </View>
      {showPace ? (
        <View style={styles.pace}>
          <TargetPaceCards pace={pace} view={view} onSelect={onPace} showAggressive={showAggressive} />
        </View>
      ) : null}
      {hold ? (
        <View style={styles.note}>
          <View style={styles.noteIcon}>
            <RefreshCw size={16} color={color.secondary} />
          </View>
          <Text style={styles.noteText}>{targetHoldCopy.note(holdBand(unit))}</Text>
        </View>
      ) : null}
    </View>
  );
};

const small = { fontSize: type.bodySm.size, lineHeight: type.bodySm.line } as const;

const styles = StyleSheet.create({
  card: { marginTop: space.lg, padding: space.md, borderRadius: radius.md, backgroundColor: color.surfaceContainerHigh },
  label: { ...small, fontFamily: font.label, color: color.onSurfaceVariant },
  stepper: { marginTop: space.sm, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  btn: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHighest,
  },
  pressed: { transform: [{ scale: 0.95 }] },
  value: {
    fontFamily: font.display,
    fontSize: type.displayMetric.size,
    lineHeight: type.displayMetric.line,
    letterSpacing: type.displayMetric.size * type.displayMetric.tracking,
    color: color.onSurface,
  },
  unitSmall: { fontFamily: font.headlineSemi, fontSize: type.headlineSm.size },
  meta: { marginTop: space.sm, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  current: { ...small, fontFamily: font.body, color: color.onSurfaceVariant },
  tag: { ...small, fontFamily: font.label, color: color.primaryContainer },
  pace: { marginTop: space.lg },
  note: {
    marginTop: space.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: radius.DEFAULT,
    borderWidth: 1,
    borderColor: color.surfaceContainerHighest,
    backgroundColor: color.surfaceContainerLow,
  },
  noteIcon: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHigh,
  },
  noteText: { ...small, flex: 1, fontFamily: font.body, color: color.onSurface },
});
