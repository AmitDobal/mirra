import { Minus, Plus } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { haptics } from "@/lib/haptics";
import { color, font, radius, space, type } from "@/theme/tokens";
import { Chip } from "@/ui";

type Props<U extends string> = {
  /** Field name for screen readers ("age", "height"). */
  readonly name: string;
  readonly value: string;
  readonly unit?: string;
  readonly valueA11y?: string;
  readonly onStep: (dir: 1 | -1) => void;
  readonly units?: readonly U[];
  readonly activeUnit?: U;
  readonly onUnit?: (u: U) => void;
};

/**
 * Numeric answer stub (age / height / weight): display-lg value in a surface-high pill with
 * − / + steppers and an optional unit toggle. AMI-195 replaces it with the Stitch wheel/ruler.
 */
export const NumberStepper = <U extends string>({
  name,
  value,
  unit,
  valueA11y,
  onStep,
  units,
  activeUnit,
  onUnit,
}: Props<U>) => {
  const step = (dir: 1 | -1) => {
    haptics.select();
    onStep(dir);
  };
  return (
    <View style={styles.root}>
      {units && onUnit ? (
        <View style={styles.units}>
          {units.map((u) => (
            <Chip key={u} label={u} selected={u === activeUnit} onPress={() => onUnit(u)} />
          ))}
        </View>
      ) : null}
      <View style={styles.row}>
        <StepButton label={`Decrease ${name}`} onPress={() => step(-1)} Icon={Minus} />
        <View accessible accessibilityLabel={valueA11y ?? `${value} ${unit ?? ""}`.trim()} style={styles.pill}>
          <Text style={styles.value}>{value}</Text>
          {unit ? <Text style={styles.unit}>{unit}</Text> : null}
        </View>
        <StepButton label={`Increase ${name}`} onPress={() => step(1)} Icon={Plus} />
      </View>
    </View>
  );
};

const StepButton = ({ label, onPress, Icon }: { label: string; onPress: () => void; Icon: typeof Minus }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} style={styles.btn}>
    <Icon size={20} color={color.onSurface} />
  </Pressable>
);

const styles = StyleSheet.create({
  root: { marginTop: space.xl, alignItems: "center", gap: space.lg },
  units: { flexDirection: "row", gap: space.sm },
  row: { flexDirection: "row", alignItems: "center", gap: space.md },
  pill: {
    minWidth: 180,
    height: 64,
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
    gap: 8,
    paddingTop: 6,
    paddingHorizontal: space.lg,
    borderRadius: radius.full,
    backgroundColor: color.surfaceContainerHigh,
  },
  value: {
    fontFamily: font.display,
    fontSize: type.displayLg.size,
    lineHeight: type.displayLg.line,
    color: color.onSurface,
  },
  unit: { fontFamily: font.body, fontSize: type.bodyLg.size, color: color.onSurfaceVariant },
  btn: {
    width: space.touch,
    height: space.touch,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHighest,
  },
});
