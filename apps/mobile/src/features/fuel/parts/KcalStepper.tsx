import { Minus, Plus } from "lucide-react-native";
import { Pressable, Text, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";

import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { useDigitRoll } from "@/ui/motion/micro";

type Props = {
  readonly label: string;
  readonly unit?: string;
  readonly value: number;
  readonly step: number;
  readonly max: number;
  readonly onChange: (n: number) => void;
};

const Btn = ({ label, onPress, children }: { readonly label: string; readonly onPress: () => void; readonly children: React.ReactNode }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    hitSlop={6}
    style={sx("h-9 w-9 items-center justify-center rounded-full bg-surface-container-highest")}
  >
    {children}
  </Pressable>
);

/** Big number between − / + buttons; tap the number to type. Digit roll on change. */
export const KcalStepper = ({ label, unit, value, step, max, onChange }: Props) => {
  const roll = useDigitRoll(value);
  const set = (n: number) => onChange(Math.min(max, Math.max(0, n)));
  return (
    <View style={sx("min-w-0 flex-1 gap-space-sm rounded-lg bg-surface-container-low p-space-md")}>
      <CapsLabel>{label}</CapsLabel>
      <View style={sx("flex-row items-center justify-between gap-1")}>
        <Btn label={`Less ${label}`} onPress={() => set(value - step)}>
          <Minus size={18} color={color.onSurface} />
        </Btn>
        <Animated.View style={[sx("min-w-0 flex-1 flex-row items-baseline justify-center"), roll]}>
          <TextInput
            accessibilityLabel={`${label} amount`}
            value={String(value)}
            onChangeText={(t) => set(Number(t.replace(/[^0-9]/g, "")) || 0)}
            keyboardType="number-pad"
            style={sx("p-0 text-center font-display text-headline-md text-on-surface")}
          />
          {unit ? <Text style={sx("font-body text-body-sm text-on-surface-variant")}>{unit}</Text> : null}
        </Animated.View>
        <Btn label={`More ${label}`} onPress={() => set(value + step)}>
          <Plus size={18} color={color.onSurface} />
        </Btn>
      </View>
    </View>
  );
};
