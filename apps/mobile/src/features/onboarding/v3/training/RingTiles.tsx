import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { color, font, radius, type } from "@/theme/tokens";

import { sessionArc } from "./training-model";

const RING = 44;
const STROKE = 4;
const R = (RING - STROKE) / 2;
const C = 2 * Math.PI * R;

/** Arc ring: track + lime share of an hour, starting at 12 o'clock (Stitch s08d). */
const Ring = ({ share }: { readonly share: number }) => (
  <Svg width={RING} height={RING} style={styles.ring}>
    <Circle cx={RING / 2} cy={RING / 2} r={R} stroke={color.surfaceContainerHighest} strokeWidth={STROKE} fill="none" />
    <Circle
      cx={RING / 2}
      cy={RING / 2}
      r={R}
      stroke={color.primaryFixed}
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
              <Pressable
                key={m}
                accessibilityRole="radio"
                accessibilityLabel={`${m} ${unit}`}
                accessibilityState={{ selected: on, checked: on }}
                onPress={() => onPick(m)}
                style={({ pressed }) => [styles.tile, on ? styles.on : null, pressed ? styles.pressed : null]}
              >
                <Ring share={sessionArc(m)} />
                <Text style={styles.value}>{m}</Text>
                <Text style={styles.unit}>{unit}</Text>
              </Pressable>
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
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  on: { borderWidth: 2, borderColor: color.primaryFixed, backgroundColor: color.surfaceContainerHigh },
  pressed: { transform: [{ scale: 0.98 }] },
  ring: { marginBottom: 6, transform: [{ rotate: "-90deg" }] },
  value: {
    fontFamily: font.display,
    fontSize: type.displayMetric.size,
    lineHeight: 40,
    letterSpacing: type.displayMetric.size * type.displayMetric.tracking,
    color: color.onSurface,
  },
  unit: { marginTop: 2, fontFamily: font.body, fontSize: type.bodySm.size, lineHeight: 16, color: color.onSurfaceVariant },
});
