import { StyleSheet, View } from "react-native";

import { layout } from "@/theme/r5";
import { StatTile } from "@/ui/kit";

type Props = {
  readonly minutes: number;
  readonly workoutDone: boolean;
  readonly fuelTarget: number;
  readonly fuelLeft: number;
  readonly fuelOver: boolean;
  readonly fuelOverBy: number;
  /** 0..100 of the kcal target eaten. */
  readonly fuelPct: number;
  readonly onFuel: () => void;
};

/**
 * Today's two numbers (spec r5-revamp §8 Today): training minutes and kcal left. Each
 * tile is label + number + bar; the Fuel tile opens the Fuel tab. No target set = a dash,
 * never a zero that looks like a real value.
 */
export const TodayTargets = ({
  minutes,
  workoutDone,
  fuelTarget,
  fuelLeft,
  fuelOver,
  fuelOverBy,
  fuelPct,
  onFuel,
}: Props) => {
  const hasFuel = fuelTarget > 0;
  return (
    <View style={styles.row}>
      <StatTile
        label={workoutDone ? "Trained" : "Train"}
        value={minutes > 0 ? minutes : "—"}
        unit={minutes > 0 ? "min" : "rest day"}
        progress={minutes > 0 ? (workoutDone ? 1 : 0) : undefined}
        accessibilityLabel={
          minutes > 0 ? `${workoutDone ? "Trained" : "Training"} ${minutes} minutes today` : "Rest day, no training planned"
        }
      />
      <StatTile
        tone="surface"
        label={fuelOver ? "Over by" : "Fuel left"}
        value={hasFuel ? (fuelOver ? fuelOverBy : fuelLeft) : "—"}
        unit="kcal"
        progress={hasFuel ? fuelPct / 100 : undefined}
        onPress={onFuel}
        accessibilityLabel={
          hasFuel
            ? fuelOver
              ? `Over by ${fuelOverBy} kilocalories. Open Fuel`
              : `${fuelLeft} kilocalories left of ${fuelTarget}. Open Fuel`
            : "No calorie target yet. Open Fuel"
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: layout.gutter },
});
