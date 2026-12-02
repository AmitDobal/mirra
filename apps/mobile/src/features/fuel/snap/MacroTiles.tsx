import { View } from "react-native";

import { RESULT } from "@/content/meal-snap";
import { sx } from "@/theme/sx";
import { StatTile } from "@/ui/visual/StatTile";

import { macroShares, type Macros } from "./snap-model";

/** s53 three macro tiles (shared `StatTile`): caps label, number, thin bar = share of energy. */
export const MacroTiles = ({ totals }: { readonly totals: Macros }) => {
  const share = macroShares(totals);
  return (
    <View style={sx("mx-5 mt-4 flex-row gap-3")}>
      <StatTile label={RESULT.protein} value={`${totals.proteinG}`} unit="g" pct={share.p} barTone="lime" />
      <StatTile label={RESULT.carbs} value={`${totals.carbsG}`} unit="g" pct={share.c} barTone="lilac" />
      <StatTile label={RESULT.fat} value={`${totals.fatG}`} unit="g" pct={share.f} barTone="lime" />
    </View>
  );
};
