import { Play } from "lucide-react-native";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import {
  getTrainerPersonaOption,
  TRAINER_PERSONA_OPTIONS,
  type TrainerPersonaId,
} from "@/content/trainer-personas";
import { personaPortrait } from "@/features/trainer/PersonaAvatar";
import { haptics } from "@/lib/haptics";
import { color, font, radius, type } from "@/theme/tokens";

type Props = {
  readonly value: TrainerPersonaId;
  readonly onSelect: (id: TrainerPersonaId) => void;
};

const COLS = 3;

/**
 * S09i persona cards: 3 × 2 grid (10 pt gaps), 132 pt cards with the real 64 pt persona
 * portrait + name; picked = surface-high + 2 pt lime border.
 */
export const TrainerCards = ({ value, onSelect }: Props) => {
  const rows: (typeof TRAINER_PERSONA_OPTIONS)[number][][] = [];
  for (let i = 0; i < TRAINER_PERSONA_OPTIONS.length; i += COLS) rows.push(TRAINER_PERSONA_OPTIONS.slice(i, i + COLS));
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Trainer voice" style={styles.grid}>
      {rows.map((row) => (
        <View key={row.map((p) => p.id).join("-")} style={styles.row}>
          {row.map((p) => {
            const on = p.id === value;
            return (
              <Pressable
                key={p.id}
                accessibilityRole="radio"
                accessibilityLabel={`${p.name}. ${p.shortTagline}`}
                accessibilityState={{ selected: on, checked: on }}
                onPress={() => {
                  haptics.select();
                  onSelect(p.id);
                }}
                style={({ pressed }) => [styles.card, on ? styles.on : null, pressed ? styles.pressed : null]}
              >
                <View style={styles.portrait}>
                  <Image
                    source={personaPortrait(p.id)}
                    accessibilityIgnoresInvertColors
                    resizeMode="cover"
                    style={styles.img}
                  />
                </View>
                <Text numberOfLines={2} style={styles.name}>
                  {p.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
};

/** S09i sample-line strip: lime play disc + the picked persona's line. */
export const SampleLine = ({ personaId, onPress }: { readonly personaId: TrainerPersonaId; readonly onPress?: () => void }) => {
  const p = getTrainerPersonaOption(personaId);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${p.name} says: ${p.sampleLine}`}
      onPress={onPress}
      style={styles.strip}
    >
      <View style={styles.play}>
        <Play size={18} color={color.onPrimaryFixed} fill={color.onPrimaryFixed} />
      </View>
      <Text numberOfLines={2} style={styles.line}>
        {p.sampleLine}
      </Text>
    </Pressable>
  );
};

const PORTRAIT = 64;

const styles = StyleSheet.create({
  grid: { gap: 10 },
  row: { flexDirection: "row", gap: 10 },
  card: {
    flex: 1,
    height: 132,
    alignItems: "center",
    paddingTop: 14,
    paddingHorizontal: 6,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  on: { borderWidth: 2, borderColor: color.primaryFixed, backgroundColor: color.surfaceContainerHigh },
  pressed: { transform: [{ scale: 0.97 }] },
  portrait: {
    width: PORTRAIT,
    height: PORTRAIT,
    borderRadius: radius.full,
    overflow: "hidden",
    backgroundColor: color.surfaceContainerHigh,
  },
  img: { width: PORTRAIT, height: PORTRAIT },
  name: {
    marginTop: 10,
    textAlign: "center",
    fontFamily: font.headlineSemi,
    fontSize: type.labelLg.size,
    lineHeight: 18,
    color: color.onSurface,
  },
  strip: {
    marginTop: 16,
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  play: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.primaryFixed,
  },
  line: {
    flex: 1,
    marginLeft: 12,
    fontFamily: font.body,
    fontSize: type.bodyMd.size,
    lineHeight: type.bodyMd.line,
    color: color.onSurface,
  },
});
