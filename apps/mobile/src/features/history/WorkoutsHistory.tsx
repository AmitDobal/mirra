import { router } from "expo-router";
import { Activity } from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { HISTORY } from "@/content/history";
import { DayHistorySheet } from "@/features/today/DayHistorySheet";
import { getDayHistory, type DayHistory } from "@/lib/api";
import { listSessionsApi, type WorkoutHistorySession } from "@/lib/api/workouts";
import { layout, radii, tone } from "@/theme/r5";
import { ListRow, StatTile, Tag } from "@/ui/kit";

import { DateTile, HubList } from "./HubParts";
import { paddedRange, workoutRows, workoutTiles } from "./hub-model";
import { useRangeList } from "./use-range-list";

type Props = { readonly window: { readonly from: string; readonly to: string }; readonly active: boolean };

const fetchSessions = (range: { readonly from: string; readonly to: string }, cursor: string | null) =>
  listSessionsApi(paddedRange(range), cursor);
const startWorkout = () => router.replace("/(tabs)/today");

/**
 * History → Workouts (spec r6-discoverability §5): two numbers, then one row per session
 * (date tile, name, `45 min · 11 sets`, `Done`). A row opens that day's sheet. A session
 * started from one of the user's own workouts shows that workout's name (the API's title).
 * The strength map is strength history, so it is the last row.
 */
export const WorkoutsHistory = ({ window, active }: Props) => {
  const list = useRangeList<WorkoutHistorySession>("workouts", window, active, fetchSessions);
  const rows = useMemo(() => workoutRows(list.items, window), [list.items, window]);
  const tiles = useMemo(() => workoutTiles(list.items, window), [list.items, window]);
  const [day, setDay] = useState<DayHistory | null>(null);
  const [open, setOpen] = useState(false);

  const openDay = useCallback((date: string) => {
    void getDayHistory(date)
      .then((h) => {
        setDay(h);
        setOpen(true);
      })
      .catch(() => undefined);
  }, []);

  return (
    <>
      <HubList
        tab="workouts"
        rows={rows.length}
        loading={list.loading}
        failed={list.failed}
        offline={list.offline}
        hasMore={list.hasMore}
        onMore={list.loadMore}
        onRetry={list.reload}
        onEmptyAction={startWorkout}
        top={
          <View style={styles.tiles}>
            <StatTile label={HISTORY.workouts} value={tiles.count.value} unit={tiles.count.unit} />
            <StatTile label={HISTORY.totalSets} value={tiles.sets.value} unit={tiles.sets.unit} />
          </View>
        }
      >
        {rows.map((r) => (
          <ListRow
            key={r.id}
            leading={<DateTile weekday={r.weekday} day={r.day} />}
            title={r.title}
            sub={r.line}
            trailing={r.done ? <Tag tone="lime" label={HISTORY.done} /> : undefined}
            accessibilityLabel={`${r.title}, ${r.weekday} ${r.day}, ${r.line}${r.done ? `, ${HISTORY.done}` : ""}`}
            onPress={() => openDay(r.date)}
          />
        ))}
        <ListRow
          leading={
            <View style={styles.icon}>
              <Activity size={22} color={tone.text} />
            </View>
          }
          title={HISTORY.strengthMap}
          onPress={() => router.push("/strength")}
        />
      </HubList>
      <DayHistorySheet history={day} visible={open} onClose={() => setOpen(false)} />
    </>
  );
};

const styles = StyleSheet.create({
  tiles: { flexDirection: "row", gap: layout.gutter },
  icon: {
    width: layout.control,
    height: layout.control,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
});
