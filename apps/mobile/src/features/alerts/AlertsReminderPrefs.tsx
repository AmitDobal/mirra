import { useEffect } from "react";
import { StyleSheet, Switch, View } from "react-native";

import { ALERTS } from "@/content/alerts";
import { grid, layout, tone } from "@/theme/r5";
import { Txt } from "@/ui/kit";

import { useAlertsStore } from "./alerts-store";

type RowProps = {
  readonly title: string;
  readonly value: boolean;
  readonly onChange: (v: boolean) => void;
};

/** One reminder: title on one line, lime switch that never shrinks (layout rule L-9). */
const PrefRow = ({ title, value, onChange }: RowProps) => (
  <View style={styles.row}>
    <Txt role="body" ink="body" numberOfLines={1} style={styles.title}>
      {title}
    </Txt>
    <Switch
      accessibilityLabel={title}
      accessibilityState={{ checked: value }}
      value={value}
      onValueChange={onChange}
      trackColor={{ false: tone.field, true: tone.accent }}
      thumbColor={value ? tone.onAccent : tone.textMuted}
    />
  </View>
);

/**
 * Reminder switches (streak, workout). Lives in You › Alerts since s69 (AMI-213 mounts it as-is:
 * keep this name and the no-props signature). Loads prefs itself when mounted outside the inbox.
 * It draws no card of its own: the rows sit inside the You settings card.
 */
export const AlertsReminderPrefs = () => {
  const prefs = useAlertsStore((s) => s.prefs);
  const hydrate = useAlertsStore((s) => s.hydrate);
  const updatePrefs = useAlertsStore((s) => s.updatePrefs);

  useEffect(() => {
    if (!prefs) void hydrate();
  }, [prefs, hydrate]);

  if (!prefs) return null;
  return (
    <View style={styles.group}>
      <PrefRow
        title={ALERTS.reminders.streak}
        value={prefs.streakReminders}
        onChange={(v) => void updatePrefs({ streakReminders: v })}
      />
      <PrefRow
        title={ALERTS.reminders.workout}
        value={prefs.workoutReminders}
        onChange={(v) => void updatePrefs({ workoutReminders: v })}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  group: { paddingBottom: grid.x2 },
  row: { minHeight: layout.tapMin, flexDirection: "row", alignItems: "center", gap: grid.x3 },
  title: { flex: 1, minWidth: 0 },
});
