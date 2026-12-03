import { StyleSheet, View } from "react-native";

import { HISTORY } from "@/content/history";
import { grid, layout } from "@/theme/r5";
import { Card, ProgressFill, StatTile, Txt } from "@/ui/kit";

import type { HistoryKpis, MacroAverages } from "./history-model";
import { macroRows, macroValue, onTargetPct, onTargetTile, proteinTile, workoutsTile, type MacroKey } from "./history-view";

type Props = {
  readonly kpis: HistoryKpis;
  readonly proteinAvg: number | null;
};

/**
 * Two number tiles (audit F-05: no `N/A`): days on target with a bar, and workouts. A tile
 * with nothing behind it shows a dash and a unit that says why.
 */
export const KpiRow = ({ kpis, proteinAvg }: Props) => {
  const target = onTargetTile(kpis);
  const workouts = workoutsTile(kpis);
  const protein = proteinTile(proteinAvg);
  return (
    <View style={styles.stack}>
      <View style={styles.row}>
        <StatTile
          label={HISTORY.onTarget}
          value={target.value}
          unit={target.unit}
          progress={kpis.daysLogged > 0 ? onTargetPct(kpis) / 100 : undefined}
          accessibilityLabel={
            kpis.daysLogged > 0 ? `On target ${kpis.daysOnTarget} of ${kpis.daysLogged} logged days` : "On target: nothing logged yet"
          }
        />
        <StatTile
          label={HISTORY.workouts}
          value={workouts.value}
          unit={workouts.unit}
          accessibilityLabel={`Workouts: ${kpis.workoutSessions > 0 ? kpis.workoutSessions : "none yet"}`}
        />
      </View>
      <View style={styles.row}>
        <StatTile
          tone="lilac"
          label={HISTORY.protein}
          value={protein.value}
          unit={protein.unit}
          accessibilityLabel={proteinAvg === null ? "Protein: not logged" : `Protein: ${Math.round(proteinAvg)} grams a day on average`}
        />
      </View>
    </View>
  );
};

const LABEL: Record<MacroKey, string> = { protein: HISTORY.protein, carbs: HISTORY.carbs, fat: HISTORY.fat };
const FILL: Record<MacroKey, "lime" | "lilac"> = { protein: "lilac", carbs: "lime", fat: "lime" };

type MacroProps = {
  readonly averages: MacroAverages;
  readonly proteinTarget: number | null;
  readonly carbsTarget: number | null;
  readonly fatTarget: number | null;
};

/** Macro card: average per logged day against the daily target, one bar each (fills once). */
export const MacroAdherence = ({ averages, proteinTarget, carbsTarget, fatTarget }: MacroProps) => (
  <Card>
    <View style={styles.macros}>
      {macroRows(averages, { protein: proteinTarget, carbs: carbsTarget, fat: fatTarget }).map((row) => (
        <View key={row.key} accessible accessibilityLabel={`${LABEL[row.key]}: ${macroValue(row)}`} style={styles.macro}>
          <View style={styles.line}>
            <Txt role="subhead" style={styles.flex}>
              {LABEL[row.key]}
            </Txt>
            <Txt role="bodySm" ink="muted">
              {macroValue(row)}
            </Txt>
          </View>
          <ProgressFill value={row.pct} target={100} tone={FILL[row.key]} height={6} />
        </View>
      ))}
    </View>
  </Card>
);

const styles = StyleSheet.create({
  stack: { gap: layout.gutter },
  row: { flexDirection: "row", gap: layout.gutter },
  macros: { gap: grid.x4 },
  macro: { gap: grid.x2 },
  line: { flexDirection: "row", alignItems: "baseline", gap: grid.x3 },
  flex: { minWidth: 0, flex: 1 },
});
