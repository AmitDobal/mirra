import { Minus, Plus } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { strengthBaselineCopy as c } from "@/content/onboarding-flow";
import { haptics } from "@/lib/haptics";
import { color, font, radius, space, type } from "@/theme/tokens";

import { formatWeight, stepReps, stepWeightKg } from "../quiz-v2-model";
import type { BaselineLiftId, StrengthBaselineRow, WeightUnit } from "../types";

type Props = {
  readonly lift: BaselineLiftId;
  readonly row: StrengthBaselineRow | null;
  readonly unit: WeightUnit;
  readonly onAdd: () => void;
  readonly onChange: (row: StrengthBaselineRow) => void;
  readonly onClear: () => void;
};

type StepperProps = {
  readonly label: string;
  readonly value: string;
  readonly unit?: string;
  readonly size: number;
  readonly onStep: (dir: 1 | -1) => void;
};

const Stepper = ({ label, value, unit, size, onStep }: StepperProps) => {
  const btn = [styles.btn, { width: size, height: size }];
  const press = (dir: 1 | -1) => {
    haptics.select();
    onStep(dir);
  };
  return (
    <View style={styles.col}>
      <Text style={styles.caps}>{label}</Text>
      <View style={styles.stepper}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label.toLowerCase()}`}
          onPress={() => press(-1)}
          style={({ pressed }) => [btn, pressed && styles.pressed]}
        >
          <Minus size={16} color={color.onSurface} strokeWidth={2.5} />
        </Pressable>
        <View style={styles.valueRow}>
          {/* "102.5" steps down a size so 3-digit loads fit the half-width stepper (Stitch note). */}
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={[styles.value, value.length >= 3 ? styles.valueLong : null]}
          >
            {value}
          </Text>
          {unit ? <Text style={styles.unit}>{unit}</Text> : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label.toLowerCase()}`}
          onPress={() => press(1)}
          style={({ pressed }) => [btn, pressed && styles.pressed]}
        >
          <Plus size={16} color={color.onSurface} strokeWidth={2.5} />
        </Pressable>
      </View>
    </View>
  );
};

/** Stitch S06c lift card: collapsed "Add set" row, or weight (user units) + reps steppers. */
export const BaselineLiftRow = ({ lift, row, unit, onAdd, onChange, onClear }: Props) => {
  const name = c.lifts[lift];
  if (!row) {
    return (
      <View style={[styles.card, styles.collapsed]}>
        <Text style={styles.name}>{name}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${c.addSet}, ${name}`}
          hitSlop={8}
          onPress={() => {
            haptics.select();
            onAdd();
          }}
          style={styles.add}
        >
          <Plus size={18} color={color.primaryContainer} />
          <Text style={styles.addText}>{c.addSet}</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.name}>{name}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`${c.clear} ${name}`} hitSlop={8} onPress={onClear}>
          <Text style={styles.clear}>{c.clear}</Text>
        </Pressable>
      </View>
      <View style={styles.grid}>
        <Stepper
          label={c.weight}
          value={formatWeight(row.weightKg, unit)}
          unit={unit}
          size={36}
          onStep={(d) => onChange({ ...row, weightKg: stepWeightKg(row.weightKg, d, unit) })}
        />
        <Stepper label={c.reps} value={`${row.reps}`} size={40} onStep={(d) => onChange({ ...row, reps: stepReps(row.reps, d) })} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerHigh,
  },
  collapsed: { height: 64, paddingVertical: 0, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  name: { fontFamily: font.headlineSemi, fontSize: type.headlineSm.size, lineHeight: type.headlineSm.line, color: color.onSurface },
  clear: { fontFamily: font.label, fontSize: type.labelMd.size, lineHeight: type.labelMd.line, color: color.secondary },
  add: { flexDirection: "row", alignItems: "center", gap: 6 },
  addText: { fontFamily: font.label, fontSize: type.labelMd.size, lineHeight: type.labelMd.line, color: color.primaryContainer },
  grid: { marginTop: 12, flexDirection: "row", gap: space.md },
  col: { flex: 1 },
  caps: {
    fontFamily: font.labelBold,
    fontSize: type.labelCaps.size,
    lineHeight: type.labelCaps.line,
    letterSpacing: type.labelCaps.size * type.labelCaps.tracking,
    textTransform: "uppercase",
    color: color.onSurfaceVariant,
  },
  stepper: {
    marginTop: space.xs,
    padding: 6,
    gap: space.xs,
    borderRadius: radius.DEFAULT,
    backgroundColor: color.surfaceContainer,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  btn: { borderRadius: radius.full, alignItems: "center", justifyContent: "center", backgroundColor: color.surfaceContainerHighest },
  pressed: { transform: [{ scale: 0.95 }] },
  valueRow: { flexShrink: 1, minWidth: 0, flexDirection: "row", alignItems: "baseline", gap: 2 },
  valueLong: { fontSize: type.headlineSm.size },
  value: {
    flexShrink: 1,
    fontFamily: font.headline,
    fontSize: type.headlineMd.size,
    lineHeight: type.headlineMd.line,
    color: color.onSurface,
  },
  unit: { fontFamily: font.bodyMedium, fontSize: type.bodySm.size, color: color.onSurfaceVariant },
});
