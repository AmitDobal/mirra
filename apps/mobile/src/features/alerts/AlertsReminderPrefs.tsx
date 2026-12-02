import { useEffect } from "react";
import { Switch, Text, View } from "react-native";

import { ALERTS } from "@/content/alerts";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";

import { useAlertsStore } from "./alerts-store";

type RowProps = {
  readonly title: string;
  readonly value: boolean;
  readonly onChange: (v: boolean) => void;
};

const PrefRow = ({ title, value, onChange }: RowProps) => (
  <View style={sx("flex-row items-center justify-between py-space-xs")}>
    <Text style={sx("font-body-medium text-body-md text-on-surface")}>{title}</Text>
    <Switch
      accessibilityLabel={title}
      value={value}
      onValueChange={onChange}
      trackColor={{ false: color.surfaceContainerHighest, true: color.primaryFixedDim }}
      thumbColor={value ? color.onPrimaryFixed : color.onSurfaceVariant}
    />
  </View>
);

/**
 * Reminder switches (streak, workout). Lives in You › Alerts since s69 (AMI-213 mounts it as-is:
 * keep this name and the no-props signature). Loads prefs itself when mounted outside the inbox.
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
    <View style={sx("mb-space-md rounded-lg bg-surface-container-low px-space-md py-space-sm")}>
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
