import { StyleSheet, Text, View } from "react-native";
import { useShallow } from "zustand/react/shallow";

import { useOnboardingStore } from "../../store";
import { GiveBackFrame, giveBackType } from "../training/GiveBackFrame";
import { weekView } from "../training/training-model";
import { WeekPills } from "../training/WeekPills";

/** R4 week (Stitch s08r): "180 min a week" · "4 workouts, 45 min each." + week pills. */
export const WeekReflect = () => {
  const a = useOnboardingStore(useShallow((s) => ({ trainingDays: s.trainingDays, sessionMinutes: s.sessionMinutes })));
  const v = weekView(a);
  return (
    <GiveBackFrame
      id="week"
      a11y={v.a11y}
      line={v.line}
      big={
        <View style={styles.row}>
          <Text style={giveBackType.number}>{v.minutes}</Text>
          <Text style={[giveBackType.unit, styles.unit]}>{v.unit}</Text>
        </View>
      }
    >
      <WeekPills days={a.trainingDays} />
    </GiveBackFrame>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "baseline" },
  unit: { marginLeft: 10 },
});
