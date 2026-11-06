import { Minus, Plus } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { haptics } from "@/lib/haptics";
import { color, font, radius, type } from "@/theme/tokens";

import { formatWeight, stepReps, stepWeightKg } from "../../quiz-v2-model";
import type { StrengthBaselineRow, WeightUnit } from "../../types";

type CardProps = {
  readonly name: string;
  readonly value: string;
  readonly unit: string;
  readonly onStep: (dir: 1 | -1) => void;
};

/** One s06i stepper card: display value, unit, − / + discs. */
const StepCard = ({ name, value, unit, onStep }: CardProps) => {
  const press = (dir: 1 | -1) => {
    haptics.select();
    onStep(dir);
  };
  return (
    <View accessible={false} style={styles.card}>
      <Text
        accessibilityLabel={`${value} ${unit}`}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={styles.value}
      >
        {value}
      </Text>
      <Text style={styles.unit}>{unit}</Text>
      <View style={styles.btns}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${name}`}
          hitSlop={4}
          onPress={() => press(-1)}
          style={({ pressed }) => [styles.btn, pressed ? styles.btnPressed : null]}
        >
          <Minus size={16} color={color.onSurface} strokeWidth={2.5} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${name}`}
          hitSlop={4}
          onPress={() => press(1)}
          style={({ pressed }) => [styles.btn, pressed ? styles.btnPressed : null]}
        >
          <Plus size={16} color={color.onSurface} strokeWidth={2.5} />
        </Pressable>
      </View>
    </View>
  );
};

type Props = {
  readonly row: StrengthBaselineRow;
  readonly unit: WeightUnit;
  readonly repsUnit: string;
  readonly onChange: (row: StrengthBaselineRow) => void;
};

/** S06i weight + reps cards for the lift picked above (user units: 5 lb / 2.5 kg steps). */
export const LiftCards = ({ row, unit, repsUnit, onChange }: Props) => (
  <View style={styles.row}>
    <StepCard
      name="weight"
      value={formatWeight(row.weightKg, unit)}
      unit={unit}
      onStep={(dir) => onChange({ ...row, weightKg: stepWeightKg(row.weightKg, dir, unit) })}
    />
    <StepCard
      name="reps"
      value={`${row.reps}`}
      unit={repsUnit}
      onStep={(dir) => onChange({ ...row, reps: stepReps(row.reps, dir) })}
    />
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 16 },
  card: {
    flex: 1,
    height: 150,
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  value: {
    fontFamily: font.display,
    fontSize: type.displayMetric.size,
    lineHeight: type.displayMetric.line,
    color: color.onSurface,
  },
  unit: { marginTop: 2, fontFamily: font.body, fontSize: type.bodyMd.size, lineHeight: 20, color: color.onSurfaceVariant },
  btns: { marginTop: 12, flexDirection: "row", gap: 10 },
  btn: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHigh,
  },
  btnPressed: { backgroundColor: color.surfaceContainerHighest },
});
