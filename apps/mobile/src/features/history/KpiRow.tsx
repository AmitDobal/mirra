import { Dumbbell } from "lucide-react-native";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { HISTORY } from "@/content/history";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { IconTile } from "@/ui/visual/IconTile";

import { NA, type HistoryDay, type HistoryKpis } from "./history-model";
import { onTargetLabel, onTargetPct, targetDots, type DotTone } from "./history-view";

const DOT: Record<DotTone, string> = {
  on: color.primaryFixed,
  off: color.secondary,
  none: color.surfaceContainerHighest,
};

const Tile = ({ label, children }: { readonly label: string; readonly children: ReactNode }) => (
  <View
    style={sx("min-w-0 flex-1 justify-between rounded-[24px] border border-surface-container-high bg-surface-container-low p-3")}
  >
    <CapsLabel numberOfLines={1}>{label}</CapsLabel>
    {children}
  </View>
);

const Big = ({ children }: { readonly children: string }) => (
  <Text
    numberOfLines={1}
    adjustsFontSizeToFit
    style={[sx("mt-1 font-display text-headline-md text-on-surface"), { fontVariant: ["tabular-nums"] }]}
  >
    {children}
  </Text>
);

/** Week / day: one dot per elapsed day. Month: a thin bar of the on-target share. */
const TargetMeter = ({ days, kpis, today }: { days: readonly HistoryDay[]; kpis: HistoryKpis; today: string }) => {
  const dots = targetDots(days, today);
  if (dots === null) {
    return (
      <View style={sx("mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-container-highest")}>
        <View style={{ width: `${onTargetPct(kpis)}%`, height: 6, borderRadius: 3, backgroundColor: color.primaryFixed }} />
      </View>
    );
  }
  return (
    <View style={sx("mt-2 h-1.5 flex-row items-center gap-1")}>
      {dots.map((tone, i) => (
        <View key={i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: DOT[tone] }} />
      ))}
    </View>
  );
};

type Props = {
  readonly days: readonly HistoryDay[];
  readonly kpis: HistoryKpis;
  readonly proteinAvg: number | null;
  readonly today: string;
  readonly loading?: boolean;
};

/** S54 three number tiles: `ON TARGET 5/7` + day dots, `WORKOUTS 4` + dumbbell, `PROTEIN 142 g avg`. */
export const KpiRow = ({ days, kpis, proteinAvg, today, loading = false }: Props) => (
  <View style={[sx("mb-4 flex-row gap-3"), { opacity: loading ? 0.5 : 1 }]}>
    <Tile label={HISTORY.onTarget}>
      <Big>{onTargetLabel(kpis)}</Big>
      <TargetMeter days={days} kpis={kpis} today={today} />
    </Tile>
    <Tile label={HISTORY.workouts}>
      <View style={sx("flex-row items-center justify-between")}>
        <Big>{kpis.workoutSessions > 0 ? String(kpis.workoutSessions) : NA}</Big>
        <IconTile icon={Dumbbell} size={28} />
      </View>
      <View style={sx("h-1.5")} />
    </Tile>
    <Tile label={HISTORY.protein}>
      <Big>{proteinAvg === null ? NA : String(proteinAvg)}</Big>
      <Text style={sx("font-body text-body-sm text-on-surface-variant")}>{HISTORY.gAvg}</Text>
    </Tile>
  </View>
);
