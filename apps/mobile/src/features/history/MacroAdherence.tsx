import { Text, View } from "react-native";

import { HISTORY } from "@/content/history";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";

import type { MacroAverages } from "./history-model";
import { macroRows, type MacroKey } from "./history-view";

const LABEL: Record<MacroKey, string> = { protein: HISTORY.protein, carbs: HISTORY.carbs, fat: HISTORY.fat };
const FILL: Record<MacroKey, string> = {
  protein: color.primaryFixed,
  carbs: color.secondary,
  fat: color.onSurfaceVariant,
};

type Props = {
  readonly averages: MacroAverages;
  readonly proteinTarget: number | null;
  readonly carbsTarget: number | null;
  readonly fatTarget: number | null;
};

/** S54 macro card: per-logged-day average vs daily target, one thin bar each. */
export const MacroAdherence = ({ averages, proteinTarget, carbsTarget, fatTarget }: Props) => (
  <View style={sx("mb-4 gap-3 rounded-[24px] border border-surface-container-high bg-surface-container-low p-4")}>
    {macroRows(averages, { protein: proteinTarget, carbs: carbsTarget, fat: fatTarget }).map((row) => (
      <View key={row.key} accessible accessibilityLabel={`${LABEL[row.key]} ${row.value}`}>
        <View style={sx("flex-row items-center justify-between")}>
          <Text style={sx("font-label text-label-lg text-on-surface")}>{LABEL[row.key]}</Text>
          <Text
            style={[sx("font-headline-semi text-label-lg text-on-surface-variant"), { fontVariant: ["tabular-nums"] }]}
          >
            {row.value}
          </Text>
        </View>
        <View style={sx("mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-container-highest")}>
          <View style={{ width: `${row.pct}%`, height: 6, borderRadius: 3, backgroundColor: FILL[row.key] }} />
        </View>
      </View>
    ))}
  </View>
);
