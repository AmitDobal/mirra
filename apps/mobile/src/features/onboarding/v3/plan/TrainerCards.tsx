import { Image, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import {
  getTrainerPersonaOption,
  TRAINER_PERSONA_OPTIONS,
  type TrainerPersonaId,
} from "@/content/trainer-personas";
import { personaCutout } from "@/features/trainer/PersonaAvatar";
import { haptics } from "@/lib/haptics";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Enter, Txt } from "@/ui/kit";
import { useDigitRoll } from "@/ui/motion/micro";

import { PickPressable } from "../PickPressable";

type Props = {
  readonly value: TrainerPersonaId;
  readonly onSelect: (id: TrainerPersonaId) => void;
};

const COLS = 3;
/** Entrance slots 0 and 1 belong to the question row and the answer block. */
const FIRST_ROW_ENTER = 2;

/**
 * Coach picker (r5 spec §5, §8): 3 × 2 grid. Each coach is a cutout on a lilac card that
 * clips the shoulders; the picked card turns lime. The card colour is the only selected state,
 * so nothing shifts. Press scale and select spring come from `PickPressable`.
 */
export const TrainerCards = ({ value, onSelect }: Props) => {
  const rows: (typeof TRAINER_PERSONA_OPTIONS)[number][][] = [];
  for (let i = 0; i < TRAINER_PERSONA_OPTIONS.length; i += COLS) rows.push(TRAINER_PERSONA_OPTIONS.slice(i, i + COLS));
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Trainer voice" style={styles.grid}>
      {rows.map((row, r) => (
        <Enter key={row.map((p) => p.id).join("-")} index={FIRST_ROW_ENTER + r} style={styles.row}>
          {row.map((p) => {
            const on = p.id === value;
            return (
              <PickPressable
                key={p.id}
                selected={on}
                accessibilityRole="radio"
                accessibilityLabel={`${p.name}. ${p.shortTagline}`}
                accessibilityState={{ selected: on, checked: on }}
                onPress={() => {
                  haptics.select();
                  onSelect(p.id);
                }}
                style={styles.cell}
              >
                <View style={[styles.card, on ? styles.on : null]}>
                  <Image
                    source={personaCutout(p.id)}
                    accessibilityIgnoresInvertColors
                    fadeDuration={0}
                    resizeMode="contain"
                    style={styles.img}
                  />
                </View>
                <Txt role="buttonSm" ink={on ? "strong" : "muted"} center numberOfLines={1} fit>
                  {p.name}
                </Txt>
              </PickPressable>
            );
          })}
        </Enter>
      ))}
    </View>
  );
};

/**
 * What the picked coach sounds like: one quoted line that rolls in when the pick changes.
 * Plain text, not a button: there is no audio preview before purchase.
 */
export const SampleLine = ({ personaId }: { readonly personaId: TrainerPersonaId }) => {
  const p = getTrainerPersonaOption(personaId);
  const roll = useDigitRoll(p.id);
  return (
    <View accessible accessibilityLabel={`${p.name} says: ${p.sampleLine}`} style={styles.strip}>
      <Animated.View style={roll}>
        <Txt role="body" center numberOfLines={2}>
          {`\u201C${p.sampleLine}\u201D`}
        </Txt>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  grid: { gap: grid.x4, marginBottom: grid.x4 },
  row: { flexDirection: "row", gap: layout.gutter },
  cell: { flex: 1, gap: grid.x2 },
  // Square card; the cutout stands on its bottom edge and the card clips the shoulders.
  card: {
    aspectRatio: 1,
    overflow: "hidden",
    justifyContent: "flex-end",
    borderRadius: radii.tile,
    backgroundColor: tone.accent2,
  },
  on: { backgroundColor: tone.accent },
  // Head room: the trimmed cutout drops 8 pt; the card clips the same 8 pt off the shoulders.
  img: { width: "100%", height: "100%", transform: [{ translateY: grid.x2 }] },
  strip: {
    minHeight: layout.cta,
    justifyContent: "center",
    paddingHorizontal: grid.x4,
    paddingVertical: grid.x3,
    borderRadius: radii.tile,
    backgroundColor: tone.card,
  },
});
