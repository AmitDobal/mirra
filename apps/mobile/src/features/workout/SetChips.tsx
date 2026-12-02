import { Check } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { color } from "@/theme/tokens";
import { sx } from "@/theme/sx";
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

/** s63 set circle look: done = lime + check, active = lime ring, upcoming = dim card. */
const circleTone = (done: boolean, active: boolean): string => {
  if (done) return `bg-primary-fixed ${active ? "border-on-surface" : "border-primary-fixed"}`;
  if (active) return "bg-surface border-primary-fixed";
  return "bg-surface-container-low border-surface-container-high";
};

const Circle = ({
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
  onPress: () => void;
}) => {
  const pop = useCheckPop(slot.done);
  const spring = useSelectSpring(active);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
    >
      <Animated.View
        style={[sx(`h-11 w-11 items-center justify-center rounded-full border ${circleTone(slot.done, active)}`), spring]}
      >
        {slot.done ? (
          <Animated.View style={pop}>
            <Check size={20} color={color.onPrimaryFixed} strokeWidth={3} />
          </Animated.View>
        ) : (
          <Text style={sx(`font-label text-label-lg ${active ? "text-on-surface" : "text-on-surface-variant"}`)}>
            {slot.n}
          </Text>
        )}
      </Animated.View>
    </Pressable>
  );
};

/** One circle per set: check = logged (tap to edit), ring = the one being logged. */
export const SetChips = ({ sets, setIndex, editingSet, targetReps, onSelect, formatLoad }: Props) => (
  <View style={sx("flex-row flex-wrap items-center justify-center gap-3")}>
    {sets.map((s) => {
      const active = editingSet === s.n || (editingSet === null && s.n === setIndex && !s.done);
      return (
        <Circle
          key={s.n}
          slot={s}
          active={active}
          disabled={!s.done && s.n !== setIndex}
          label={`Set ${s.n}, ${s.done ? `${chipText(s, targetReps, formatLoad)}, tap to edit` : `${targetReps} reps`}`}
          onPress={() => onSelect(s.n)}
        />
      );
    })}
  </View>
);
