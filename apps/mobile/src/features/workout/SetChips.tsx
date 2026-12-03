import { Check } from "lucide-react-native";
import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { grid, layout, radii, tone } from "@/theme/r5";
import { Txt } from "@/ui/kit";
import { useCheckPop, useSelectSpring } from "@/ui/motion";

import type { SetSlot } from "./workout-store";

type Props = {
  readonly sets: readonly SetSlot[];
  /** Current (next-to-log) set number. */
  readonly setIndex: number;
  readonly editingSet: number | null;
  readonly targetReps: string;
  readonly onSelect: (n: number) => void;
  /** Logged load in the user's unit (kg default). */
  readonly formatLoad?: (kg: number) => string;
};

const formatKg = (kg: number) => (Number.isInteger(kg) ? `${kg}` : kg.toFixed(1));

/** Spoken value: `100×8` once logged; bodyweight (0 kg) says `8 reps`. */
const chipText = (s: SetSlot, targetReps: string, fmt: (kg: number) => string = formatKg): string => {
  // Upcoming chips show the range only: the header already says "8–12 reps" (s63, live budget 12).
  if (!s.done) return targetReps;
  const reps = s.reps ?? 0;
  return s.weightKg ? `${fmt(s.weightKg)}×${reps}` : `${reps} reps`;
};

/** Set circle look: done = lime + check, active = lime ring, upcoming = dim. */
const circleLook = (done: boolean, active: boolean) => {
  if (done) return active ? styles.doneEditing : styles.done;
  return active ? styles.active : styles.upcoming;
};

const Circle = memo(({
  slot,
  active,
  label,
  disabled,
  onPress,
}: {
  slot: SetSlot;
  active: boolean;
  label: string;
  disabled: boolean;
  onPress: (n: number) => void;
}) => {
  const pop = useCheckPop(slot.done);
  const spring = useSelectSpring(active);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={() => onPress(slot.n)}
    >
      <Animated.View style={[styles.circle, circleLook(slot.done, active), spring]}>
        {slot.done ? (
          <Animated.View style={pop}>
            <Check size={20} color={tone.onAccent} strokeWidth={3} />
          </Animated.View>
        ) : (
          <Txt role="button" ink={active ? "strong" : "muted"}>
            {slot.n}
          </Txt>
        )}
      </Animated.View>
    </Pressable>
  );
});
Circle.displayName = "SetCircle";

/** One circle per set: check = logged (tap to edit), ring = the one being logged. */
export const SetChips = memo(({ sets, setIndex, editingSet, targetReps, onSelect, formatLoad }: Props) => (
  <View style={styles.row}>
    {sets.map((s) => {
      const active = editingSet === s.n || (editingSet === null && s.n === setIndex && !s.done);
      return (
        <Circle
          key={s.n}
          slot={s}
          active={active}
          disabled={!s.done && s.n !== setIndex}
          label={`Set ${s.n}, ${s.done ? `${chipText(s, targetReps, formatLoad)}, tap to edit` : `${targetReps} reps`}`}
          onPress={onSelect}
        />
      );
    })}
  </View>
));
SetChips.displayName = "SetChips";

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: grid.x3 },
  circle: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    borderWidth: 2,
  },
  done: { backgroundColor: tone.accent, borderColor: tone.accent },
  doneEditing: { backgroundColor: tone.accent, borderColor: tone.text },
  active: { backgroundColor: tone.canvas, borderColor: tone.accent },
  upcoming: { backgroundColor: tone.card, borderColor: tone.field },
});
