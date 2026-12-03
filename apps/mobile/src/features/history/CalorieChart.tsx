import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { HISTORY } from "@/content/history";
import type { HistoryRange } from "@/lib/api";
import { grid, text, tone } from "@/theme/r5";
import { Card, Chip, Tag, Txt } from "@/ui/kit";
import { useDigitRoll } from "@/ui/motion/micro";
import { CountUpText } from "@/ui/visual/CountUpText";
import { InfoButton } from "@/ui/visual/InfoButton";

import { BarPlot } from "./BarPlot";
import { todayIso, type HistoryDay, type HistoryKpis } from "./history-model";
import { avgDelta, chartView, growKey } from "./history-view";

type Props = {
  readonly days: readonly HistoryDay[];
  readonly range: HistoryRange;
  readonly kpis: HistoryKpis;
  readonly hasData: boolean;
};

/**
 * History hero (spec r5-revamp §8): `Avg per day` and the number (counts up, then counts
 * from the old value when the window changes), how far from target, and the bars, which
 * grow from the baseline once per range change. Only drawn when the window has data.
 */
export const CalorieChart = ({ days, range, kpis, hasData }: Props) => {
  const [showWorkouts, setShowWorkouts] = useState(false);
  const view = chartView(days, range, kpis.target, todayIso());
  const delta = avgDelta(kpis);
  const roll = useDigitRoll(delta ?? "");
  const minutes = days.map((d) => d.workoutMinutes);
  const hasMinutes = minutes.some((m) => m > 0);
  const logged = days.filter((d) => d.logged).length;
  const avg = kpis.avgDaily;

  return (
    <Card size="hero">
      <View style={styles.top}>
        <Txt role="label" style={styles.flex}>
          {HISTORY.avgDay}
        </Txt>
        <InfoButton text={HISTORY.info} accessibilityLabel="What the colours mean" />
      </View>
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={
          avg === null ? "No meals logged in this period" : `Average ${avg.toLocaleString("en-US")} kcal a day, ${logged} days logged`
        }
        style={styles.number}
      >
        {avg === null ? (
          <Txt role="heading">No meals logged</Txt>
        ) : (
          <>
            <CountUpText value={avg} numberOfLines={1} style={[text.metricLg, { color: tone.text }]} />
            <Txt role="subhead" ink="muted">
              kcal
            </Txt>
          </>
        )}
        {delta ? (
          <Animated.View style={roll}>
            <Tag tone="lilac" label={`${delta} vs target`} />
          </Animated.View>
        ) : null}
      </View>
      <View style={styles.plot}>
        <BarPlot
          view={view}
          target={kpis.target}
          minutes={minutes}
          showWorkouts={showWorkouts}
          growKey={growKey(range, days[0]?.date ?? "", hasData)}
          empty={null}
        />
      </View>
      {hasMinutes ? (
        <View style={styles.toggle}>
          <Chip
            label={showWorkouts ? "Hide workouts" : "Show workouts"}
            accessibilityLabel="Workout minutes line"
            selected={showWorkouts}
            onPress={() => setShowWorkouts((v) => !v)}
          />
        </View>
      ) : null}
    </Card>
  );
};

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  flex: { flex: 1 },
  number: { flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", gap: grid.x2, marginTop: grid.x1 },
  plot: { marginTop: grid.x4 },
  toggle: { flexDirection: "row", marginTop: grid.x4 },
});
