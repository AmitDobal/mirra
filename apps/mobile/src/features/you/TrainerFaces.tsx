import { Check } from "lucide-react-native";
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { TRAINER_PERSONA_OPTIONS, type TrainerPersonaId } from "@/content/trainer-personas";
import { personaPortrait } from "@/features/trainer/PersonaAvatar";
import { color, space } from "@/theme/tokens";
import { sx } from "@/theme/sx";
import { useCheckPop, usePressScale, useSelectSpring } from "@/ui/motion";

const FACE = 56;

type FaceProps = {
  readonly id: TrainerPersonaId;
  readonly name: string;
  readonly selected: boolean;
  readonly disabled: boolean;
  readonly onPress: () => void;
};

/** One 56 pt portrait: press scale, selection spring, check pop on the chosen face. */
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
        style={[styles.face, selected ? styles.ringOn : styles.ringOff, disabled && !selected ? sx("opacity-60") : null]}
      >
        <Image source={personaPortrait(id)} style={styles.photo} resizeMode="cover" accessibilityIgnoresInvertColors />
      </Pressable>
      {selected ? (
        <Animated.View style={[styles.check, pop]} pointerEvents="none">
          <Check size={11} color={color.onPrimaryFixed} strokeWidth={3.5} />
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
  bleed: { marginHorizontal: -space.margin },
  row: { gap: 12, paddingHorizontal: space.margin, paddingVertical: 2 },
  face: {
    width: FACE,
    height: FACE,
    borderRadius: FACE / 2,
    overflow: "hidden",
    backgroundColor: color.surfaceContainerHigh,
    alignItems: "center",
    justifyContent: "center",
  },
  ringOff: { borderWidth: 1, borderColor: color.surfaceContainerHigh },
  ringOn: { borderWidth: 2, borderColor: color.primaryFixed, padding: 2 },
  photo: { width: "100%", height: "100%", borderRadius: FACE / 2 },
  check: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.primaryFixed,
    borderWidth: 1,
    borderColor: color.surface,
  },
});
