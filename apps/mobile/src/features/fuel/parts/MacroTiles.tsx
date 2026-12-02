import { View } from "react-native";

import { FUEL } from "@/content/fuel";
import { macroMeter } from "@/lib/macro-meter";
import { sx } from "@/theme/sx";
import { StatTile } from "@/ui/visual/StatTile";

type Macro = { readonly logged: number; readonly target: number | null };

type Props = {
  readonly protein: Macro;
  readonly carbs: Macro;
  readonly fat: Macro;
};

const tile = (label: string, m: Macro, tone: "lime" | "lilac") => {
  const target = m.target ?? 0;
  return (
    <StatTile
      key={label}
      label={label}
      value={`${Math.round(m.logged)}`}
      unit={target > 0 ? `/${Math.round(target)} g` : "g"}
      pct={macroMeter(m.logged, target).pct}
      barTone={tone}
    />
  );
};

/** S50 three macro tiles: number first, thin bar, no sentences. */
export const MacroTiles = ({ protein, carbs, fat }: Props) => (
  <View style={sx("mb-space-md flex-row gap-space-sm")}>
    {tile(FUEL.protein, protein, "lime")}
    {tile(FUEL.carbs, carbs, "lilac")}
    {tile(FUEL.fat, fat, "lime")}
  </View>
);
