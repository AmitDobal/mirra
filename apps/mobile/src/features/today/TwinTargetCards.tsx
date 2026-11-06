import { View } from "react-native";

import { s16LiveWorkoutHud, s19LogMeal } from "../../../assets/stitch";
import { sx } from "@/theme/sx";
import { StatTile } from "@/ui/visual";
import { focusLabel } from "./focus-label";

type Props = {
  readonly focus: string | null;
  readonly minutes: number;
  readonly totalSets: number;
  /** True once today has logged activity. */
  readonly workoutDone: boolean;
  readonly fuelTarget: number;
  readonly proteinTarget: number | null;
  readonly fuelPct: number;
};

/** S15c twin target cards: workout (minutes + sets) and fuel (kcal target), both photo-led. */
export const TwinTargetCards = ({
  focus,
  minutes,
  totalSets,
  workoutDone,
  fuelTarget,
  proteinTarget,
  fuelPct,
}: Props) => {
  const focusName = focusLabel(focus);
  return (
    <View style={sx("mb-space-md flex-row gap-space-sm")}>
      <StatTile
        label="Workout target"
        chip={focusName ? { label: focusName, tone: "lime" } : undefined}
        photo={s16LiveWorkoutHud.athleteDeepSquat}
        value={minutes > 0 ? `${minutes}m` : "—"}
        unit={totalSets > 0 ? `${totalSets} sets total` : "Rest day"}
        pct={workoutDone ? 100 : 0}
      />
      <StatTile
        label="Fuel target"
        chip={proteinTarget ? { label: `${proteinTarget}g protein`, tone: "lilac" } : undefined}
        photo={s19LogMeal.mealFlankSteak}
        value={fuelTarget ? fuelTarget.toLocaleString() : "—"}
        unit="kcal target"
        pct={fuelPct}
        barTone="lilac"
      />
    </View>
  );
};
