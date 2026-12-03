import { Minus, Plus } from "lucide-react-native";
import { memo, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";

import { grid, layout, radii, text as type, tone } from "@/theme/r5";
import { Txt } from "@/ui/kit";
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
export const SetStepper = memo(({ label, unit, value, onStep, onCommit, disabled }: Props) => {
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
    <View style={[styles.card, disabled ? styles.off : null]}>
      <Txt role="label" ink="muted" center numberOfLines={1}>
        {label}
      </Txt>
      <View style={styles.row}>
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
            style={[type.metric, styles.input]}
          />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${label} ${formatValue(value)} ${unit}, tap to type`}
            onPress={handleStartTyping}
            style={styles.value}
          >
            <Animated.Text numberOfLines={1} style={[type.metric, styles.number, roll]}>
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
});
SetStepper.displayName = "SetStepper";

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
      <Animated.View style={[styles.step, press.style]}>
        <Icon size={18} color={tone.text} strokeWidth={2.5} />
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    gap: grid.x1,
    borderRadius: radii.tile,
    padding: grid.x3,
    backgroundColor: tone.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: tone.hairline,
  },
  off: { opacity: 0.4 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  value: { minWidth: 0, flex: 1, minHeight: layout.tapMin, alignItems: "center", justifyContent: "center" },
  number: { color: tone.text, fontVariant: ["tabular-nums"] },
  input: { minWidth: 0, flex: 1, padding: 0, textAlign: "center", color: tone.accent },
  step: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
});
