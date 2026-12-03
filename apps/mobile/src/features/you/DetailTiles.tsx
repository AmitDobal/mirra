import type { LucideIcon } from "lucide-react-native";
import { Cake, Gauge, Pencil, Ruler, Scale, Target, User } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { profileCopy } from "@/content/profile";
import { grid, layout, radii, text, tone } from "@/theme/r5";
import { Card, Chip, Txt } from "@/ui/kit";
import { useDigitRoll } from "@/ui/motion/micro";
import Animated from "react-native-reanimated";

import type { Units } from "./profile-format";
import type { DetailTile as Tile, DetailTileId } from "./you-view";

const d = profileCopy.details;

const ICONS: Record<DetailTileId, LucideIcon> = {
  sex: User,
  ageYears: Cake,
  heightCm: Ruler,
  weightKg: Scale,
  goalWeightKg: Target,
  pace: Gauge,
};

/**
 * Value tile: label + icon on top, the value below (it rolls when a save changes it). An
 * unset value reads `Tap to add`, never `Not set` (audit Y-03). The whole tile opens the editor.
 */
export const DetailTile = ({ tile, onPress }: { tile: Tile; onPress: () => void }) => {
  const Icon = ICONS[tile.id];
  const shown = tile.empty ? d.add : tile.value;
  const roll = useDigitRoll(shown);
  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${tile.label}, ${tile.empty ? d.add : `${tile.value}${tile.unit ? ` ${tile.unit}` : ""}`}. Edit`}
      style={styles.cell}
    >
      <View style={styles.tile}>
        <View style={styles.top}>
          <Txt role="label" numberOfLines={1} style={styles.flex}>
            {tile.label}
          </Txt>
          <Icon size={18} color={tile.accent ? tone.accent : tone.textMuted} />
        </View>
        <Animated.View style={[styles.valueRow, roll]}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            maxFontSizeMultiplier={1.3}
            style={[tile.empty ? text.subhead : text.metric, styles.shrink, { color: tile.empty ? tone.textMuted : tile.accent ? tone.accent : tone.text }]}
          >
            {shown}
          </Text>
          {tile.unit && !tile.empty ? (
            <Txt role="bodySm" ink="muted">
              {tile.unit}
            </Txt>
          ) : null}
        </Animated.View>
      </View>
    </Card>
  );
};

/** Units row: label left, two kit chips right (the picked one is lime and springs). Saves `units`. */
export const UnitsTile = ({ units, saving, onChange }: { units: Units; saving: boolean; onChange: (u: Units) => void }) => (
  <Card>
    <View style={styles.units}>
      <Txt role="subhead" style={styles.flex}>
        {d.units}
      </Txt>
      <Chip label={d.kg} accessibilityLabel="Kilograms" selected={units === "metric"} disabled={saving} onPress={() => onChange("metric")} />
      <Chip label={d.lb} accessibilityLabel="Pounds" selected={units === "imperial"} disabled={saving} onPress={() => onChange("imperial")} />
    </View>
  </Card>
);

/** About tile: label, the user's note (or a short prompt), pencil. */
export const AboutTile = ({ text: note, empty, onPress }: { text: string; empty: boolean; onPress: () => void }) => (
  <Card onPress={onPress} accessibilityLabel={`${profileCopy.rows.lifestyleNotes}, ${note}. Edit`}>
    <View style={styles.about}>
      <View style={styles.aboutCopy}>
        <Txt role="label">{profileCopy.rows.lifestyleNotes}</Txt>
        <Txt role="body" ink={empty ? "muted" : "strong"} numberOfLines={3}>
          {note}
        </Txt>
      </View>
      <View style={styles.pencil}>
        <Pencil size={18} color={tone.text} />
      </View>
    </View>
  </Card>
);

const styles = StyleSheet.create({
  cell: { flex: 1 },
  flex: { minWidth: 0, flex: 1 },
  shrink: { flexShrink: 1 },
  tile: { minHeight: 76, justifyContent: "space-between", gap: grid.x3 },
  top: { flexDirection: "row", alignItems: "center", gap: grid.x2 },
  valueRow: { flexDirection: "row", alignItems: "baseline", gap: grid.x1 },
  units: { flexDirection: "row", alignItems: "center", gap: grid.x2 },
  about: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  aboutCopy: { minWidth: 0, flex: 1, gap: grid.x1 },
  pencil: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
});
