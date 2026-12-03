import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { tone } from "@/theme/r5";
import { font, type } from "@/theme/tokens";

import { NumberStepper } from "../NumberStepper";
import { useScreenReader } from "../use-screen-reader";
import { Ruler } from "./Ruler";
import { UnitToggle } from "./UnitToggle";
import { rulerClamp, type RulerSpec } from "./you-models";

type Props<U extends string> = {
  /** Field name for screen readers ("height", "weight", "goal weight"). */
  readonly name: string;
  readonly big: string;
  /** Unit after the big number (lb / kg); none for `5′ 6″`. */
  readonly unit?: string;
  readonly valueA11y: string;
  /** Under the big number (S06e delta / hold band pill). */
  readonly pill?: ReactNode;
  readonly units?: readonly U[];
  readonly activeUnit?: U;
  readonly onUnit?: (u: U) => void;
  readonly spec: RulerSpec;
  readonly value: number;
  readonly label: (v: number) => string;
  readonly onChange: (v: number) => void;
};

/**
 * Height / weight / goal-weight answer (Stitch s05e, s05f, s06e): optional unit toggle, the
 * display-lg value (+ unit), an optional pill, then the ruler. Screen reader on: − / + stepper.
 */
export const MeasureRuler = <U extends string>(p: Props<U>) => {
  const screenReader = useScreenReader();
  const toggle = p.units && p.activeUnit && p.onUnit ? (
    <UnitToggle units={p.units} active={p.activeUnit} onChange={p.onUnit} />
  ) : null;

  if (screenReader) {
    return (
      <View style={styles.root}>
        {toggle}
        <NumberStepper
          name={p.name}
          value={p.big}
          unit={p.unit}
          valueA11y={p.valueA11y}
          onStep={(dir) => p.onChange(rulerClamp(p.spec, p.value + dir))}
        />
        {p.pill}
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {toggle}
      <View
        accessible
        accessibilityLabel={`${p.name}: ${p.valueA11y}`}
        style={[styles.value, toggle ? styles.valueAfterToggle : null]}
      >
        <Text style={styles.big}>{p.big}</Text>
        {p.unit ? <Text style={styles.unit}>{p.unit}</Text> : null}
      </View>
      {p.pill ? <View style={styles.pill}>{p.pill}</View> : null}
      <View style={styles.ruler}>
        <Ruler key={p.activeUnit ?? "one"} spec={p.spec} value={p.value} label={p.label} onChange={p.onChange} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { alignItems: "center", marginTop: 8 },
  value: { flexDirection: "row", alignItems: "baseline", justifyContent: "center", gap: 6 },
  valueAfterToggle: { marginTop: 32 },
  big: {
    fontFamily: font.display,
    fontSize: type.displayLg.size,
    lineHeight: type.displayLg.line,
    letterSpacing: type.displayLg.size * type.displayLg.tracking,
    color: tone.textBody,
  },
  unit: {
    fontFamily: font.headlineSemi,
    fontSize: type.headlineMd.size,
    lineHeight: type.headlineMd.line,
    color: tone.textMuted,
  },
  pill: { marginTop: 10 },
  ruler: { alignSelf: "stretch", marginTop: 24 },
});
