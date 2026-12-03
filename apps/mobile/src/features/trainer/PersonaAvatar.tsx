import { Image, StyleSheet, View } from "react-native";

import { s09bTrainers } from "../../../assets/stitch";
import {
  getTrainerPersonaOption,
  type TrainerPersonaId,
} from "@/content/trainer-personas";
import { radii, tone } from "@/theme/r5";

const PORTRAITS: Record<TrainerPersonaId, number> = {
  drill: s09bTrainers.drill,
  honey: s09bTrainers.honey,
  wit: s09bTrainers.wit,
  spark: s09bTrainers.spark,
  zen: s09bTrainers.zen,
  rival: s09bTrainers.rival,
};

/**
 * r5 coach cutouts (spec §5): transparent head-and-shoulders WebP, 320 px (2x the largest
 * 160 pt slot). Always drawn on a brand-colour card or disc, never on the canvas.
 */
const CUTOUTS: Record<TrainerPersonaId, number> = {
  drill: require("../../../assets/trainers/drill.webp"),
  honey: require("../../../assets/trainers/honey.webp"),
  wit: require("../../../assets/trainers/wit.webp"),
  spark: require("../../../assets/trainers/spark.webp"),
  zen: require("../../../assets/trainers/zen.webp"),
  rival: require("../../../assets/trainers/rival.webp"),
};

/** Opaque photo portrait for a persona id (screens not yet on the cutout set). */
export const personaPortrait = (personaId: string): number =>
  PORTRAITS[getTrainerPersonaOption(personaId).id];

/** Transparent coach cutout for a persona id (unknown ids fall back like `getTrainerPersonaOption`). */
export const personaCutout = (personaId: string): number =>
  CUTOUTS[getTrainerPersonaOption(personaId).id];

type Props = {
  readonly personaId: string;
  readonly size?: number;
  readonly selected?: boolean;
  /** Accent corner dot — off for head-and-shoulders cards. */
  readonly showAccentDot?: boolean;
};

/** Coach cutout on a lilac disc (lime when selected). The disc clips the shoulders. */
export const PersonaAvatar = ({
  personaId,
  size = 80,
  selected = false,
  showAccentDot = true,
}: Props) => {
  const persona = getTrainerPersonaOption(personaId);
  const showDot = showAccentDot && size >= 40;
  const dot = Math.max(10, Math.round(size * 0.18));
  return (
    <View
      accessible
      accessibilityLabel={`${persona.name} avatar`}
      style={{ width: size, height: size }}
    >
      <View style={[styles.disc, selected ? styles.on : null, { width: size, height: size }]}>
        <Image
          source={CUTOUTS[persona.id]}
          accessibilityIgnoresInvertColors
          fadeDuration={0}
          // Head room: the trimmed cutout drops 8% so the hair clears the disc edge.
          style={{ width: size, height: size, transform: [{ translateY: Math.round(size * 0.08) }] }}
          resizeMode="cover"
        />
      </View>
      {showDot ? (
        <View
          style={[
            styles.dot,
            { width: dot, height: dot, borderRadius: dot / 2, backgroundColor: persona.accent },
          ]}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  disc: { overflow: "hidden", borderRadius: radii.pill, backgroundColor: tone.accent2 },
  on: { backgroundColor: tone.accent },
  dot: { position: "absolute", right: 0, bottom: 0, borderWidth: 2, borderColor: tone.canvas },
});
