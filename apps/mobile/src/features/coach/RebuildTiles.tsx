import { Check } from "lucide-react-native";
import { Text, View } from "react-native";

import { rebuildCopy as t } from "@/content/rebuild";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { StatTile } from "@/ui/visual/StatTile";

import type { RebuildTiles as Tiles } from "./rebuild-view";

const DASH = "—";

/** Volume number with the s66 lime check when the week keeps full volume. */
const VolumeValue = ({ pct }: { readonly pct: number }) => (
  <View style={sx("flex-row items-center gap-1")}>
    <Text style={sx("font-headline text-headline-sm text-on-surface")}>{`${pct}%`}</Text>
    {pct >= 100 ? <Check size={14} color={color.primaryFixed} strokeWidth={3} /> : null}
  </View>
);

/** s66 three tiles (shared `StatTile`): Volume (lime), Kcal (lime), Recovery (lavender). */
export const RebuildTiles = ({ tiles, sets }: { readonly tiles: Tiles; readonly sets: number }) => (
  <View style={sx("flex-row gap-space-sm")}>
    <StatTile label={t.volume} value={<VolumeValue pct={tiles.volumePct} />} unit={t.sets(sets)} pct={tiles.volumePct} />
    <StatTile
      label={t.kcal}
      value={tiles.kcal != null ? tiles.kcal.toLocaleString("en-US") : DASH}
      unit={t.kcalUnit}
      pct={tiles.kcalPct}
    />
    <StatTile
      label={t.recovery}
      value={tiles.recoveryHours != null ? t.hours(tiles.recoveryHours) : DASH}
      unit={t.gap}
      pct={tiles.recoveryPct}
      barTone="lilac"
    />
  </View>
);
