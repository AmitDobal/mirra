import { Minus, Plus } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";

import { CapsLabel } from "@/ui/CapsLabel";
import { color } from "@/theme/tokens";
import { sx } from "@/theme/sx";
import { useDigitRoll, usePressScale } from "@/ui/motion";

const HOLD_DELAY_MS = 400;
const REPEAT_MS = 110;

type Props = {
  label: string;
  unit: string;
  value: number;
  /** +1 / -1 per tick; the store applies the step size. */
  onStep: (direction: 1 | -1) => void;
  /** Typed value (tap the number). */
  onCommit: (value: number) => void;
  disabled?: boolean;
};

const formatValue = (value: number) =>
  Number.isInteger(value) ? `${value}` : value.toFixed(1);

/** KG / REPS stepper: tap ± to step, hold to repeat, tap number to type. */
export const SetStepper = ({ label, unit, value, onStep, onCommit, disabled }: Props) => {
  const roll = useDigitRoll(value);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState("");
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repeatTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopRepeat = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    if (repeatTimer.current) clearInterval(repeatTimer.current);
    holdTimer.current = null;
    repeatTimer.current = null;
  };

  useEffect(() => stopRepeat, []);

  const handlePressIn = (direction: 1 | -1) => {
    if (disabled) return;
    onStep(direction);
    holdTimer.current = setTimeout(() => {
      repeatTimer.current = setInterval(() => onStep(direction), REPEAT_MS);
    }, HOLD_DELAY_MS);
  };

  const handleStartTyping = () => {
    if (disabled) return;
    setText(formatValue(value));
    setTyping(true);
  };

  /** Commit as you type: "Log Set" tapped with the keyboard up must log the typed value. */
  const handleChangeText = (next: string) => {
    setText(next);
    const parsed = Number.parseFloat(next.replace(",", "."));
    if (Number.isFinite(parsed)) onCommit(parsed);
  };

  const handleEndTyping = () => setTyping(false);

  return (
    <View style={sx("flex-1 rounded-md border border-surface-container-high bg-surface-container-low p-3")}>
      <CapsLabel style={sx("text-center")}>{label}</CapsLabel>
      <View style={sx("mt-1 flex-row items-center justify-between")}>
        <StepButton
          Icon={Minus}
          label={`Decrease ${label}`}
          onPressIn={() => handlePressIn(-1)}
          onPressOut={stopRepeat}
        />
        {typing ? (
          <TextInput
            autoFocus
            selectTextOnFocus
            keyboardType="decimal-pad"
            returnKeyType="done"
            accessibilityLabel={`${label} value`}
            value={text}
            onChangeText={handleChangeText}
            onBlur={handleEndTyping}
            onSubmitEditing={handleEndTyping}
            style={sx("min-w-0 flex-1 text-center font-headline text-headline-lg text-primary-fixed")}
          />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${label} ${formatValue(value)} ${unit}, tap to type`}
            onPress={handleStartTyping}
            style={sx("min-w-0 flex-1 items-center")}
          >
            <Animated.Text style={[sx("font-headline text-headline-lg text-on-surface"), TABULAR, roll]}>
              {formatValue(value)}
            </Animated.Text>
          </Pressable>
        )}
        <StepButton
          Icon={Plus}
          label={`Increase ${label}`}
          onPressIn={() => handlePressIn(1)}
          onPressOut={stopRepeat}
        />
      </View>
    </View>
  );
};

const TABULAR = { fontVariant: ["tabular-nums" as const] };

const StepButton = ({
  Icon,
  label,
  onPressIn,
  onPressOut,
}: {
  Icon: typeof Plus;
  label: string;
  onPressIn: () => void;
  onPressOut: () => void;
}) => {
  const press = usePressScale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPressIn={() => {
        press.onPressIn();
        onPressIn();
      }}
      onPressOut={() => {
        press.onPressOut();
        onPressOut();
      }}
    >
      <Animated.View
        style={[
          sx("h-11 w-11 items-center justify-center rounded-full border border-surface-container-high bg-surface"),
          press.style,
        ]}
      >
        <Icon size={18} color={color.onSurface} strokeWidth={2.5} />
      </Animated.View>
    </Pressable>
  );
};
