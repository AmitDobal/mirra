import { Minus, Plus } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { haptics } from "@/lib/haptics";
import { grid, layout, radii, text, tone } from "@/theme/r5";
import { Txt } from "@/ui/kit";
import { useDigitRoll } from "@/ui/motion";

type Props = {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step?: number;
  /** Unit after the number (`s`). */
  readonly unit?: string;
  readonly onChange: (next: number) => void;
};

/**
 * One stepper row in the exercise sheet: label, minus, number, plus. 44 pt buttons; the
 * number rolls on change (digit roll, off under reduced motion). At a bound the button dims.
 */
export const Stepper = ({ label, value, min, max, step = 1, unit, onChange }: Props) => {
  const roll = useDigitRoll(value);
  const bump = (dir: -1 | 1) => {
    const next = Math.min(max, Math.max(min, value + dir * step));
    if (next === value) return;
    haptics.select();
    onChange(next);
  };
  const shown = unit ? `${value} ${unit}` : `${value}`;
  return (
    <View style={styles.row}>
      <Txt role="subhead" style={styles.label} numberOfLines={1}>
        {label}
      </Txt>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Less ${label}`}
        accessibilityState={{ disabled: value <= min }}
        disabled={value <= min}
        onPress={() => bump(-1)}
        style={({ pressed }) => [styles.button, value <= min ? styles.off : null, pressed ? styles.pressed : null]}
      >
        <Minus size={18} color={tone.text} />
      </Pressable>
      <Animated.Text
        accessibilityLabel={`${label} ${shown}`}
        maxFontSizeMultiplier={1.3}
        numberOfLines={1}
        style={[text.metric, styles.value, roll]}
      >
        {shown}
      </Animated.Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`More ${label}`}
        accessibilityState={{ disabled: value >= max }}
        disabled={value >= max}
        onPress={() => bump(1)}
        style={({ pressed }) => [styles.button, value >= max ? styles.off : null, pressed ? styles.pressed : null]}
      >
        <Plus size={18} color={tone.text} />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { minHeight: layout.cta, flexDirection: "row", alignItems: "center", gap: grid.x2 },
  label: { minWidth: 0, flex: 1 },
  value: { minWidth: 88, textAlign: "center", color: tone.text, fontVariant: ["tabular-nums"] },
  button: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  off: { opacity: 0.4 },
  pressed: { opacity: 0.7 },
});
