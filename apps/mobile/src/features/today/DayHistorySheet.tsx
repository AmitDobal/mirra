import { StyleSheet, View } from "react-native";

import type { DayHistory } from "@/lib/api";
import { grid } from "@/theme/r5";
import { Button, Sheet, Txt } from "@/ui/kit";

type Props = {
  readonly history: DayHistory | null;
  readonly onClose: () => void;
};

const titleFor = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

const timeFor = (ms: number) =>
  new Date(ms).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

export const hasHistory = (h: DayHistory): boolean =>
  h.presence.state !== "none" ||
  h.workout.sessions > 0 ||
  h.meals.count > 0 ||
  h.water.loggedMl > 0 ||
  h.checkIn != null ||
  h.weightKg != null;

const Row = ({ label, value }: { readonly label: string; readonly value: string }) => (
  <View accessible accessibilityRole="text" accessibilityLabel={`${label}: ${value}`} style={styles.row}>
    <Txt role="label">{label}</Txt>
    <Txt role="body" ink="strong" numberOfLines={2} style={styles.value}>
      {value}
    </Txt>
  </View>
);

const workoutValue = (h: DayHistory): string => {
  const { sessions, completedSets, title } = h.workout;
  if (sessions > 0) {
    const sets = `${completedSets} ${completedSets === 1 ? "set" : "sets"}`;
    return `${title ?? "Workout"} · ${sets}`;
  }
  return h.plannedWorkout ? `${h.plannedWorkout.title} · not done` : "";
};

/** Read-only day detail on the kit `Sheet` (title + 44 pt close, VoiceOver reachable, AMI-215). */
export const DayHistorySheet = ({ history, onClose }: Props) => {
  if (!history) return null;
  const workout = workoutValue(history);
  const rows: [string, string][] = [];
  if (workout) rows.push(["Workout", workout]);
  if (history.meals.count > 0) {
    rows.push([
      "Meals",
      `${history.meals.kcal} kcal · ${history.meals.proteinG} g protein`,
    ]);
  }
  if (history.water.loggedMl > 0) {
    rows.push([
      "Water",
      `${history.water.loggedMl} / ${history.water.targetMl} ml`,
    ]);
  }
  if (history.checkIn)
    rows.push(["Check-in", history.checkIn.status.replace("_", " ")]);
  if (history.weightKg != null) rows.push(["Weight", `${history.weightKg} kg`]);
  if (history.presence.firstSeenAt != null) {
    rows.push(["Here at", timeFor(history.presence.firstSeenAt)]);
  }

  return (
    <Sheet visible title={titleFor(history.date)} onClose={onClose} footer={<Button variant="secondary" label="Close" onPress={onClose} />}>
      {rows.length === 0 ? (
        <Txt role="body" ink="muted">
          Nothing logged
        </Txt>
      ) : (
        <View style={styles.rows}>
          {rows.map(([label, value]) => (
            <Row key={label} label={label} value={value} />
          ))}
        </View>
      )}
    </Sheet>
  );
};

const styles = StyleSheet.create({
  rows: { gap: grid.x3 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: grid.x3 },
  value: { minWidth: 0, flex: 1, textAlign: "right" },
});
