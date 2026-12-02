import { StyleSheet, Text, View } from "react-native";

import { RESULT } from "@/content/meal-snap";
import { sx } from "@/theme/sx";
import { CountUpText } from "@/ui/visual/CountUpText";
import { RingStat } from "@/ui/visual/RingStat";

import { dayPct } from "./result-model";

type Props = { readonly kcal: number; readonly targetKcal: number };

/** s53 number row: giant kcal (count-up) + `% of day` ring (fills from 0). No target: no ring. */
export const EnergyRow = ({ kcal, targetKcal }: Props) => {
  const pct = dayPct(kcal, targetKcal);
  return (
    <View style={styles.row}>
      <View style={styles.big}>
        <CountUpText value={kcal} style={styles.kcal} numberOfLines={1} />
        <Text style={sx("font-headline-sm text-headline-sm text-on-surface-variant")}>kcal</Text>
      </View>
      {pct === null ? null : (
        <View style={styles.ring} accessible accessibilityLabel={`${pct}% of day`}>
          <RingStat pct={pct} value={`${pct}%`} size={72} stroke={6} />
          <Text style={sx("mt-1 font-label-caps text-label-caps text-on-surface-variant")}>{RESULT.ofDay}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    marginHorizontal: 20,
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  big: { flexDirection: "row", alignItems: "baseline", gap: 8, flexShrink: 1 },
  kcal: {
    ...sx("font-display-lg text-on-surface"),
    fontSize: 56,
    lineHeight: 60,
    letterSpacing: -1.5,
    fontVariant: ["tabular-nums"],
  },
  ring: { alignItems: "center" },
});
