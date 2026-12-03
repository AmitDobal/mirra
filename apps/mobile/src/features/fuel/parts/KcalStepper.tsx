import { Minus, Plus } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";

import { haptics } from "@/lib/haptics";
import { grid, layout, radii, text, tone } from "@/theme/r5";
import { Card, Txt } from "@/ui/kit";
import { useDigitRoll } from "@/ui/motion/micro";

import { clampAmount, parseAmount } from "./log-meal-model";

type Props = {
  readonly label: string;
  readonly unit: string;
  readonly value: number;
  readonly step: number;
  readonly max: number;
  readonly onChange: (n: number) => void;
};

const Btn = ({ label, onPress, children }: { readonly label: string; readonly onPress: () => void; readonly children: ReactNode }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={() => {
      haptics.step();
      onPress();
    }}
    style={({ pressed }) => [styles.btn, pressed ? styles.pressed : null]}
  >
    {children}
  </Pressable>
);

/**
 * One amount on one row (audit F-03: the unit was a 9 pt subscript). Label + unit on the left,
 * then − number +. Tap the number to type it. The number rolls on − / +, not while typing.
 */
export const KcalStepper = ({ label, unit, value, step, max, onChange }: Props) => {
  const roll = useDigitRoll(value);
  const [typing, setTyping] = useState(false);
  const set = (n: number) => onChange(clampAmount(n, max));
  return (
    <Card>
      <View style={styles.row}>
        <View style={styles.copy}>
          <Txt role="subhead" numberOfLines={1}>
            {label}
          </Txt>
          <Txt role="bodySm" ink="muted" numberOfLines={1}>
            {unit}
          </Txt>
        </View>
        <Btn label={`Less ${label}`} onPress={() => set(value - step)}>
          <Minus size={20} color={tone.text} />
        </Btn>
        <Animated.View style={[styles.number, typing ? null : roll]}>
          <TextInput
            accessibilityLabel={`${label} amount`}
            value={String(value)}
            onChangeText={(t) => onChange(parseAmount(t, max))}
            keyboardType="number-pad"
            selectTextOnFocus
            onFocus={() => setTyping(true)}
            onBlur={() => setTyping(false)}
            maxLength={String(max).length}
            maxFontSizeMultiplier={1.3}
            style={styles.input}
          />
        </Animated.View>
        <Btn label={`More ${label}`} onPress={() => set(value + step)}>
          <Plus size={20} color={tone.text} />
        </Btn>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: grid.x2 },
  copy: { minWidth: 0, flex: 1 },
  btn: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  pressed: { opacity: 0.7 },
  number: { width: 88 },
  input: { ...text.metric, padding: 0, textAlign: "center", color: tone.text },
});
