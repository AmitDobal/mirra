import { Minus, Plus } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { Text, TextInput, useWindowDimensions, View } from "react-native";
import Animated from "react-native-reanimated";

import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { useDigitRoll } from "@/ui/motion/micro";
import { PressCard } from "@/ui/visual/PressCard";

import { clampAmount, parseAmount } from "./log-meal-model";

type Props = {
  readonly label: string;
  readonly unit?: string;
  readonly value: number;
  readonly step: number;
  readonly max: number;
  readonly onChange: (n: number) => void;
};

const Btn = ({ label, onPress, children }: { readonly label: string; readonly onPress: () => void; readonly children: ReactNode }) => (
  <PressCard
    accessibilityLabel={label}
    onPress={onPress}
    style={sx("h-9 w-9 items-center justify-center rounded-full bg-surface-container-high")}
  >
    {children}
  </PressCard>
);

/** S51 stepper card: caps label, − big number + (tap the number to type). Digit roll on +/− (not while typing). */
export const KcalStepper = ({ label, unit, value, step, max, onChange }: Props) => {
  const roll = useDigitRoll(value);
  const [typing, setTyping] = useState(false);
  const narrow = useWindowDimensions().width < 380;
  const set = (n: number) => onChange(clampAmount(n, max));
  return (
    <View style={sx("min-w-0 flex-1 rounded border border-surface-container-high bg-surface-container-low p-3")}>
      <CapsLabel>{label}</CapsLabel>
      <View style={sx("mt-[10px] flex-row items-center justify-between gap-1")}>
        <Btn label={`Less ${label}`} onPress={() => set(value - step)}>
          <Minus size={20} color={color.onSurface} />
        </Btn>
        <Animated.View style={[sx("min-w-0 flex-1 flex-row items-baseline justify-center"), typing ? null : roll]}>
          <TextInput
            accessibilityLabel={`${label} amount`}
            value={String(value)}
            onChangeText={(t) => onChange(parseAmount(t, max))}
            keyboardType="number-pad"
            selectTextOnFocus
            onFocus={() => setTyping(true)}
            onBlur={() => setTyping(false)}
            maxLength={String(max).length}
            style={sx(`p-0 text-center font-headline-lg text-on-surface ${narrow ? "text-headline-md" : "text-headline-lg"}`)}
          />
          {unit ? <Text style={sx("font-label text-label-md text-on-surface-variant")}>{unit}</Text> : null}
        </Animated.View>
        <Btn label={`More ${label}`} onPress={() => set(value + step)}>
          <Plus size={20} color={color.onSurface} />
        </Btn>
      </View>
    </View>
  );
};
