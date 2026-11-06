import type { ReactNode } from "react";
import type { ImageSourcePropType } from "react-native";
import { Text, View } from "react-native";

import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { clampPct } from "@/ui/motion/micro-model";

import { PhotoThumb } from "./PhotoThumb";

type Props = {
  /** Caps label, 1-2 words. */
  readonly label: string;
  /** Small status chip next to the label. */
  readonly chip?: { readonly label: string; readonly tone: "lime" | "lilac" };
  /** Big number (string, or a node such as `CountUpText`). */
  readonly value: ReactNode;
  readonly unit: string;
  readonly photo?: ImageSourcePropType;
  readonly photoLabel?: string;
  /** 0..100 for the 4 pt bar; omit for no bar. */
  readonly pct?: number;
  readonly barTone?: "lime" | "lilac";
};

const Bar = ({ pct, fill }: { readonly pct: number; readonly fill: string }) => (
  <View style={sx("h-1.5 w-full overflow-hidden rounded-full bg-surface-container-highest")}>
    <View style={{ width: `${clampPct(pct)}%`, height: 6, borderRadius: 3, backgroundColor: fill }} />
  </View>
);

const StatChip = ({ label, tone }: { readonly label: string; readonly tone: "lime" | "lilac" }) => (
  <View
    style={sx(
      `rounded-full px-2 py-0.5 ${tone === "lime" ? "bg-surface-container-highest" : "bg-secondary-container"}`,
    )}
  >
    <Text
      numberOfLines={1}
      style={sx(`font-label-bold text-label-md ${tone === "lime" ? "text-primary-fixed" : "text-secondary"}`)}
    >
      {label}
    </Text>
  </View>
);

/** Stat tile (half width): caps label + chip, optional thumb, number, unit, thin bar. */
export const StatTile = ({ label, chip, value, unit, photo, photoLabel, pct, barTone = "lime" }: Props) => (
  <View style={sx("flex-1 gap-space-sm rounded-lg bg-surface-container-low p-space-md")}>
    <View style={sx("flex-row flex-wrap items-center gap-1")}>
      <CapsLabel>{label}</CapsLabel>
      {chip ? <StatChip label={chip.label} tone={chip.tone} /> : null}
    </View>
    <View style={sx("flex-row items-center gap-space-sm")}>
      {photo ? <PhotoThumb source={photo} accessibilityLabel={photoLabel ?? label} /> : null}
      <View style={sx("min-w-0 flex-1")}>
        {typeof value === "string" ? (
          <Text style={sx("font-headline text-headline-sm text-on-surface")}>{value}</Text>
        ) : (
          value
        )}
        <Text style={sx("font-body text-body-sm text-on-surface-variant")} numberOfLines={1}>
          {unit}
        </Text>
      </View>
    </View>
    {pct === undefined ? null : <Bar pct={pct} fill={barTone === "lime" ? color.primaryFixed : color.secondary} />}
  </View>
);
