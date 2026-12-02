import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { HISTORY } from "@/content/history";
import type { HistoryRange } from "@/lib/api";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { useSelectSpring } from "@/ui/motion/micro";
import { InfoButton } from "@/ui/visual/InfoButton";

import { BarPlot } from "./BarPlot";
import { fmtKcal, todayIso, type HistoryDay, type HistoryKpis } from "./history-model";
import { avgDelta, chartView, growKey } from "./history-view";

type Props = {
  readonly days: readonly HistoryDay[];
  readonly range: HistoryRange;
  readonly kpis: HistoryKpis;
  readonly hasData: boolean;
  /** True while the first payload for this window is in flight (no empty-state flash). */
  readonly loading: boolean;
};

type ChipProps = { readonly on: boolean; readonly onPress: () => void };

/** `Workouts` toggle chip: shows / hides the workout-minutes line (replaces the legend row). */
const WorkoutsChip = ({ on, onPress }: ChipProps) => {
  const spring = useSelectSpring(on);
  return (
    <Animated.View style={spring}>
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel="Workout minutes line"
        accessibilityState={{ checked: on }}
        hitSlop={8}
        onPress={onPress}
        style={sx(
          `flex-row items-center gap-1.5 rounded-full px-3 py-1 ${on ? "bg-surface-container-highest" : "bg-surface-container-high"}`,
        )}
      >
        <View style={{ width: 10, height: 2, borderRadius: 1, backgroundColor: on ? color.onSurface : color.outline }} />
        <Text style={sx(`font-label text-label-md ${on ? "text-on-surface" : "text-on-surface-variant"}`)}>
          {HISTORY.workoutsChip}
        </Text>
      </Pressable>
    </Animated.View>
  );
};

/** S54 hero card: `AVG / DAY` + big number + delta chip, then the bar chart from logged days. */
export const CalorieChart = ({ days, range, kpis, hasData, loading }: Props) => {
  const [showWorkouts, setShowWorkouts] = useState(false);
  const view = chartView(days, range, kpis.target, todayIso());
  const delta = avgDelta(kpis);
  const minutes = days.map((d) => d.workoutMinutes);
  const hasMinutes = minutes.some((m) => m > 0);
  const firstLoad = loading && !hasData;
  const logged = days.filter((d) => d.logged).length;
  const a11y = hasData
    ? `Average ${fmtKcal(kpis.avgDaily)} kcal a day, ${logged} days logged`
    : "Daily calories, nothing logged";

  return (
    <View
      style={sx("mb-3 rounded-[24px] border border-surface-container-high bg-surface-container-low p-4")}
    >
      <View style={sx("flex-row items-start justify-between")}>
        <CapsLabel>{HISTORY.avgDay}</CapsLabel>
        <View style={sx("flex-row items-center gap-3")}>
          {hasMinutes ? <WorkoutsChip on={showWorkouts} onPress={() => setShowWorkouts((v) => !v)} /> : null}
          <InfoButton text={HISTORY.info} accessibilityLabel="What the colours mean" />
        </View>
      </View>
      <View accessible accessibilityLabel={a11y} style={sx("mt-1 flex-row items-baseline gap-2")}>
        <Text
          style={[sx("font-display-metric text-display-metric text-on-surface"), { fontVariant: ["tabular-nums"] }]}
        >
          {firstLoad ? "…" : fmtKcal(kpis.avgDaily)}
        </Text>
        <Text style={sx("font-body text-body-md text-on-surface-variant")}>kcal</Text>
        {delta ? (
          <View style={sx("ml-1 rounded-full bg-secondary px-2 py-[2px]")}>
            <Text style={[sx("font-label-bold text-label-md text-on-secondary-fixed"), { fontVariant: ["tabular-nums"] }]}>
              {delta}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={sx("mt-4")}>
        <BarPlot
          view={view}
          target={kpis.target}
          minutes={minutes}
          showWorkouts={showWorkouts}
          growKey={growKey(range, days[0]?.date ?? "", hasData)}
          empty={!hasData && !loading ? HISTORY.emptyChart : null}
        />
      </View>
    </View>
  );
};
