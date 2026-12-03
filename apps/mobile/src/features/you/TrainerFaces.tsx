import { Check } from "lucide-react-native";
import { Pressable, ScrollView, StyleSheet } from "react-native";
import Animated from "react-native-reanimated";

import { TRAINER_PERSONA_OPTIONS, type TrainerPersonaId } from "@/content/trainer-personas";
import { PersonaAvatar } from "@/features/trainer/PersonaAvatar";
import { grid, layout, radii, tone } from "@/theme/r5";
import { useCheckPop, usePressScale, useSelectSpring } from "@/ui/motion/micro";

/** Ring 3 + gap 2 on each side of the 54 pt disc. */
const FACE = 64;
const RING = 3;
const GAP = 2;
const DISC = FACE - 2 * (RING + GAP);

type FaceProps = {
  readonly id: TrainerPersonaId;
  readonly name: string;
  readonly selected: boolean;
  readonly disabled: boolean;
  readonly onPress: () => void;
};

/** One coach cutout on a lilac disc (lime when chosen): press scale, selection spring, check pop on the chosen face. */
const Face = ({ id, name, selected, disabled, onPress }: FaceProps) => {
  const press = usePressScale();
  const spring = useSelectSpring(selected);
  const pop = useCheckPop(selected);
  return (
    <Animated.View style={[press.style, spring]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={selected ? `${name}. Active. Play voice` : `${name}. Choose and play voice`}
        accessibilityState={{ selected, disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={[styles.face, selected ? styles.ringOn : styles.ringOff, disabled && !selected ? styles.dim : null]}
      >
        <PersonaAvatar personaId={id} size={DISC} selected={selected} showAccentDot={false} decorative />
      </Pressable>
      {selected ? (
        <Animated.View style={[styles.check, pop]} pointerEvents="none">
          <Check size={12} color={tone.onAccent} strokeWidth={3.5} />
        </Animated.View>
      ) : null}
    </Animated.View>
  );
};

type Props = {
  readonly value: TrainerPersonaId;
  readonly disabled?: boolean;
  /** Tap: choose (if new) and play the voice preview. */
  readonly onPress: (id: TrainerPersonaId) => void;
};

/** s70 trainer row: six faces, lime ring + check on the active one; the last face peeks to show scroll. */
export const TrainerFaces = ({ value, disabled = false, onPress }: Props) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    accessibilityLabel="Trainer choices"
    style={styles.bleed}
    contentContainerStyle={styles.row}
  >
    {TRAINER_PERSONA_OPTIONS.map((p) => (
      <Face
        key={p.id}
        id={p.id}
        name={p.name}
        selected={p.id === value}
        disabled={disabled}
        onPress={() => onPress(p.id)}
      />
    ))}
  </ScrollView>
);

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -layout.margin },
  row: { gap: grid.x3, paddingHorizontal: layout.margin, paddingVertical: grid.x1 },
  face: {
    width: FACE,
    height: FACE,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    borderWidth: RING,
  },
  dim: { opacity: 0.6 },
  // Same box in both states, so the ring appears without moving the face.
  ringOff: { borderColor: tone.canvas },
  ringOn: { borderColor: tone.accent },
  // Badge on the avatar corner: part of the avatar drawing, not page content.
  check: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.accent,
    borderWidth: 2,
    borderColor: tone.canvas,
  },
});
