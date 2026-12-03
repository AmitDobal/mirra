import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { tone } from "@/theme/r5";
import { font, radius, type } from "@/theme/tokens";

import { sessionArc } from "./training-model";

import { PickPressable } from "../PickPressable";

const RING = 44;
const STROKE = 4;
const R = (RING - STROKE) / 2;
const C = 2 * Math.PI * R;

/** Arc ring: track + lime share of an hour, starting at 12 o'clock (Stitch s08d). */
const Ring = ({ share }: { readonly share: number }) => (
  <Svg width={RING} height={RING} style={styles.ring}>
    <Circle cx={RING / 2} cy={RING / 2} r={R} stroke={tone.field} strokeWidth={STROKE} fill="none" />
    <Circle
      cx={RING / 2}
      cy={RING / 2}
      r={R}
      stroke={tone.accent}
      strokeWidth={STROKE}
      strokeLinecap="round"
      strokeDasharray={`${C * share} ${C}`}
      fill="none"
    />
  </Svg>
);

type Props = {
  readonly minutes: readonly number[];
  readonly unit: string;
  readonly isSelected: (m: number) => boolean;
  readonly onPick: (m: number) => void;
};

/** S08d session tiles: 2×2, 140 pt, ring + display number + `min`. Single pick (radio). */
export const RingTiles = ({ minutes, unit, isSelected, onPick }: Props) => {
  const rows = [minutes.slice(0, 2), minutes.slice(2, 4)];
  return (
    <View accessibilityRole="radiogroup" style={styles.grid}>
      {rows.map((row) => (
        <View key={row.join("-")} style={styles.row}>
          {row.map((m) => {
            const on = isSelected(m);
            return (
              <PickPressable
                selected={on}
                key={m}
                accessibilityRole="radio"
                accessibilityLabel={`${m} ${unit}`}
                accessibilityState={{ selected: on, checked: on }}
                onPress={() => onPick(m)}
                style={[styles.tile, on ? styles.on : null]}
              >
                <Ring share={sessionArc(m)} />
                <Text style={styles.value}>{m}</Text>
                <Text style={styles.unit}>{unit}</Text>
              </PickPressable>
            );
          })}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  grid: { gap: 16 },
  row: { flexDirection: "row", gap: 16 },
  tile: {
    flex: 1,
    height: 140,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: tone.card,
    backgroundColor: tone.card,
  },
  on: { borderColor: tone.accent, backgroundColor: tone.cardRaised },
  ring: { marginBottom: 8, transform: [{ rotate: "-90deg" }] },
  value: {
    fontFamily: font.display,
    fontSize: type.displayMetric.size,
    lineHeight: 40,
    letterSpacing: type.displayMetric.size * type.displayMetric.tracking,
    color: tone.textBody,
  },
  unit: { marginTop: 2, fontFamily: font.body, fontSize: 14, lineHeight: 20, color: tone.textMuted },
});
