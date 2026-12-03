import { Activity, Check, Dumbbell, Shield, Sparkles, Zap, type LucideIcon } from "lucide-react-native";
import { Image, StyleSheet, View } from "react-native";

import { grid, layout, radii, tone } from "@/theme/r5";
import { Txt } from "@/ui/kit";

import type { PhysiqueId } from "../../types";
import { PHYSIQUE_CUTOUTS } from "./physique-assets";
import type { PhysiqueArt } from "./you-models";

import { PickPressable } from "../PickPressable";

const ICONS: Record<PhysiqueId, LucideIcon> = {
  lean_cut: Zap,
  athletic: Activity,
  muscular: Dumbbell,
  toned: Sparkles,
  strong: Shield,
};

const TILE = 150;
const MEDIA = 110;
const BADGE = 20;

type Props = {
  readonly order: readonly PhysiqueId[];
  readonly art: readonly PhysiqueArt[];
  readonly labels: Record<PhysiqueId, string>;
  readonly selected: PhysiqueId | null;
  readonly onPick: (id: PhysiqueId) => void;
};

/**
 * Physique tiles (spec r5-revamp §5): a transparent athlete cutout standing on a lilac
 * card, lime when picked. Two columns; the odd last tile spans the row.
 */
export const PhysiqueTiles = ({ order, art, labels, selected, onPick }: Props) => {
  const rows: PhysiqueId[][] = [];
  for (let i = 0; i < order.length; i += 2) rows.push(order.slice(i, i + 2));
  return (
    <View accessibilityRole="radiogroup" style={styles.grid}>
      {rows.map((row, r) => (
        <View key={row.join("-")} style={styles.row}>
          {row.map((id, c) => (
            <Tile
              key={id}
              id={id}
              label={labels[id]}
              art={art[r * 2 + c] ?? { kind: "icon" }}
              wide={row.length === 1}
              selected={selected === id}
              onPress={() => onPick(id)}
            />
          ))}
        </View>
      ))}
    </View>
  );
};

type TileProps = {
  readonly id: PhysiqueId;
  readonly label: string;
  readonly art: PhysiqueArt;
  readonly wide: boolean;
  readonly selected: boolean;
  readonly onPress: () => void;
};

const Tile = ({ id, label, art, wide, selected, onPress }: TileProps) => {
  const Icon = ICONS[id];
  const ink = selected ? tone.onAccent : tone.onAccent2;
  return (
    <PickPressable
      selected={selected}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected, checked: selected }}
      onPress={onPress}
      style={[styles.tile, wide ? styles.wide : null]}
    >
      <View
        style={[
          styles.media,
          wide ? styles.mediaWide : null,
          art.kind === "icon" ? styles.mediaIcon : null,
          selected ? styles.mediaOn : null,
        ]}
      >
        {art.kind === "photo" ? (
          <Image
            source={PHYSIQUE_CUTOUTS[art.gender][id]}
            resizeMode="contain"
            fadeDuration={0}
            accessibilityIgnoresInvertColors
            style={styles.cutout}
          />
        ) : (
          <Icon size={32} color={ink} />
        )}
        {selected ? (
          // Badge on the picture corner: part of the tile drawing, not page content.
          <View style={styles.badge}>
            <Check size={12} color={tone.accent} strokeWidth={3.5} />
          </View>
        ) : null}
      </View>
      <View style={wide ? styles.labelWide : styles.labelBox}>
        <Txt role="subhead" ink={selected ? "strong" : "body"} numberOfLines={1} fit>
          {label}
        </Txt>
      </View>
    </PickPressable>
  );
};

const styles = StyleSheet.create({
  grid: { gap: layout.gutter },
  row: { flexDirection: "row", gap: layout.gutter },
  tile: {
    flex: 1,
    height: TILE,
    overflow: "hidden",
    borderRadius: radii.tile,
    backgroundColor: tone.card,
  },
  wide: { flexDirection: "row", alignItems: "center", height: MEDIA },
  // The figure stands on the bottom edge of its colour card; the card clips it at the thigh.
  media: {
    height: MEDIA,
    alignItems: "center",
    justifyContent: "flex-end",
    overflow: "hidden",
    backgroundColor: tone.accent2,
  },
  mediaWide: { width: "50%" },
  mediaIcon: { justifyContent: "center" },
  mediaOn: { backgroundColor: tone.accent },
  cutout: { width: "100%", height: MEDIA - grid.x2 },
  labelBox: { flex: 1, justifyContent: "center", paddingHorizontal: grid.x3 },
  labelWide: { flex: 1, minWidth: 0, paddingHorizontal: grid.x4 },
  badge: {
    position: "absolute",
    top: grid.x2,
    right: grid.x2,
    width: BADGE,
    height: BADGE,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tone.onAccent,
  },
});
