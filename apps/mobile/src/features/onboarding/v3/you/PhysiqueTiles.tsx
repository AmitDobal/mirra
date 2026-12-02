import { Activity, Check, Dumbbell, Shield, Sparkles, Zap, type LucideIcon } from "lucide-react-native";
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from "react-native";

import { color, font, radius } from "@/theme/tokens";

import type { PhysiqueId } from "../../types";
import type { PhysiqueArt } from "./you-models";

/** Stitch s06g cut-outs (female set). Male / mixed sets wait for their Stitch export (icons meanwhile). */
const PHOTOS: Record<"female", Record<PhysiqueId, ImageSourcePropType>> = {
  female: {
    toned: require("../../../../../assets/stitch/s06g_physique_volt/female/toned.jpg"),
    lean_cut: require("../../../../../assets/stitch/s06g_physique_volt/female/lean-cut.jpg"),
    athletic: require("../../../../../assets/stitch/s06g_physique_volt/female/athletic.jpg"),
    strong: require("../../../../../assets/stitch/s06g_physique_volt/female/strong.jpg"),
    muscular: require("../../../../../assets/stitch/s06g_physique_volt/female/muscular.jpg"),
  },
};

const ICONS: Record<PhysiqueId, LucideIcon> = {
  lean_cut: Zap,
  athletic: Activity,
  muscular: Dumbbell,
  toned: Sparkles,
  strong: Shield,
};

type Props = {
  readonly order: readonly PhysiqueId[];
  readonly art: readonly PhysiqueArt[];
  readonly labels: Record<PhysiqueId, string>;
  readonly selected: PhysiqueId | null;
  readonly onPick: (id: PhysiqueId) => void;
};

/** Stitch s06g: 2-col photo tiles (150 pt, photo 110 pt), the odd last tile spans the row. */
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
  const media =
    art.kind === "photo" && art.gender === "female" ? (
      <Image source={PHOTOS.female[id]} resizeMode="cover" style={styles.photo} accessibilityIgnoresInvertColors />
    ) : (
      <View style={[styles.disc, selected ? styles.discOn : null]}>
        <Icon size={28} color={selected ? color.onPrimaryFixed : color.onSurfaceVariant} />
      </View>
    );
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected, checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, wide ? styles.wide : null, selected ? styles.on : null, pressed ? styles.pressed : null]}
    >
      <View style={wide ? styles.mediaWide : styles.media}>{media}</View>
      <View style={wide ? styles.labelWide : styles.labelBox}>
        <Text style={styles.label}>{label}</Text>
      </View>
      {selected ? (
        <View style={styles.badge}>
          <Check size={13} color={color.onPrimaryFixed} strokeWidth={3} />
        </View>
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  grid: { gap: 12 },
  row: { flexDirection: "row", gap: 12 },
  tile: {
    flex: 1,
    height: 150,
    overflow: "hidden",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  wide: { flexDirection: "row", alignItems: "center" },
  on: { borderWidth: 2, borderColor: color.primaryFixed },
  pressed: { transform: [{ scale: 0.98 }] },
  media: { height: 110, alignItems: "center", justifyContent: "center" },
  mediaWide: { width: "50%", height: "100%", alignItems: "center", justifyContent: "center" },
  photo: { width: "100%", height: "100%" },
  disc: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHigh,
  },
  discOn: { backgroundColor: color.primaryFixed },
  labelBox: { flex: 1, justifyContent: "center", paddingHorizontal: 12 },
  labelWide: { flex: 1, paddingHorizontal: 16 },
  label: { fontFamily: font.headlineSemi, fontSize: 16, lineHeight: 20, color: color.onSurface },
  badge: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 20,
    height: 20,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.primaryFixed,
  },
});
