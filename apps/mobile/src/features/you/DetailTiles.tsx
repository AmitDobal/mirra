import type { LucideIcon } from "lucide-react-native";
import { Cake, Gauge, Pencil, Ruler, Scale, Target, User } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { profileCopy } from "@/content/profile";
import { color, font } from "@/theme/tokens";
import { sx } from "@/theme/sx";
import { CapsLabel } from "@/ui/CapsLabel";
import { useSelectSpring } from "@/ui/motion";
import { PressCard } from "@/ui/visual/PressCard";
import { StepPips } from "@/ui/visual/StepPips";

import type { Units } from "./profile-format";
import { line } from "./you-settings";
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

/** s71 value tile: 32 pt icon square + caps label on top, big value (small unit) at the bottom. */
export const DetailTile = ({ tile, onPress }: { tile: Tile; onPress: () => void }) => {
  const Icon = ICONS[tile.id];
  const lime = tile.accent;
  const valueStyle = tile.empty ? s.empty : tile.pips !== null ? s.word : /\d/.test(tile.value) ? s.number : s.wordLg;
  return (
    <PressCard
      accessibilityLabel={`${tile.label}, ${tile.value}${tile.unit ? ` ${tile.unit}` : ""}. Edit`}
      onPress={onPress}
      outerStyle={sx("min-w-0 flex-1")}
      style={[sx("h-[100px] justify-between rounded-md bg-surface-container-low p-4"), line.hair]}
    >
      <View style={sx("flex-row items-center justify-between")}>
        <View style={sx("h-8 w-8 items-center justify-center rounded-[12px] bg-surface-container-high")}>
          <Icon size={16} color={lime ? color.primaryFixed : color.onSurfaceVariant} />
        </View>
        <CapsLabel style={s.outline}>{tile.label}</CapsLabel>
      </View>
      <View>
        <Text numberOfLines={1} style={[valueStyle, lime ? s.lime : null]}>
          {tile.value}
          {tile.unit ? <Text style={[s.unit, lime ? s.limeUnit : null]}>{` ${tile.unit}`}</Text> : null}
        </Text>
        {tile.pips !== null && !tile.empty ? (
          <View style={sx("mt-1")}>
            <StepPips total={3} done={tile.pips} size={8} />
          </View>
        ) : null}
      </View>
    </PressCard>
  );
};

const Seg = ({ label, active, disabled, onPress }: { label: string; active: boolean; disabled: boolean; onPress: () => void }) => {
  const spring = useSelectSpring(active);
  return (
    <Animated.View style={[sx("flex-1"), spring]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: active, disabled }}
        disabled={disabled || active}
        onPress={onPress}
        style={sx(`h-full items-center justify-center rounded-full ${active ? "bg-primary-fixed" : ""}`)}
      >
        <Text style={sx(`font-label-bold text-xs ${active ? "text-on-primary-fixed" : "text-on-surface-variant"}`)}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
};

/** s71 units tile: kg / lb segmented pill. Saves `units` (stored values stay metric). */
export const UnitsTile = ({ units, saving, onChange }: { units: Units; saving: boolean; onChange: (u: Units) => void }) => (
  <View style={[sx("h-[72px] flex-row items-center justify-between rounded-md bg-surface-container-low px-5"), line.hair]}>
    <CapsLabel style={s.outline}>{d.units}</CapsLabel>
    <View style={[sx("h-10 w-28 flex-row rounded-full bg-surface-container-high p-1"), s.segBorder]}>
      <Seg label={d.kg} active={units === "metric"} disabled={saving} onPress={() => onChange("metric")} />
      <Seg label={d.lb} active={units === "imperial"} disabled={saving} onPress={() => onChange("imperial")} />
    </View>
  </View>
);

/** s71 about tile: caps label, the user's note (or a short prompt), pencil circle. */
export const AboutTile = ({ text, empty, onPress }: { text: string; empty: boolean; onPress: () => void }) => (
  <PressCard
    accessibilityLabel={`${profileCopy.rows.lifestyleNotes}, ${text}. Edit`}
    onPress={onPress}
    style={[sx("flex-row items-center justify-between gap-3 rounded-md bg-surface-container-low p-5"), line.hair]}
  >
    <View style={sx("min-w-0 flex-1")}>
      <CapsLabel style={[s.outline, sx("mb-1.5")]}>{profileCopy.rows.lifestyleNotes}</CapsLabel>
      <Text numberOfLines={3} style={sx(`font-body-medium text-body-md ${empty ? "text-on-surface-variant" : "text-on-surface"}`)}>
        {text}
      </Text>
    </View>
    <View style={sx("h-9 w-9 items-center justify-center rounded-full bg-surface-container-high")}>
      <Pencil size={16} color={color.onSurfaceVariant} />
    </View>
  </PressCard>
);

const s = StyleSheet.create({
  outline: { color: color.outline },
  number: { fontFamily: font.headline, fontSize: 26, lineHeight: 32, color: color.onSurface },
  wordLg: { fontFamily: font.headline, fontSize: 22, lineHeight: 28, color: color.onSurface },
  word: { fontFamily: font.headline, fontSize: 20, lineHeight: 24, color: color.onSurface },
  empty: { fontFamily: font.body, fontSize: 16, lineHeight: 24, color: color.onSurfaceVariant },
  unit: { fontFamily: font.body, fontSize: 14, color: color.onSurfaceVariant },
  lime: { color: color.primaryFixed },
  limeUnit: { color: color.primaryFixed, opacity: 0.8 },
  segBorder: { borderWidth: 1, borderColor: color.outlineVariant },
});
