import { View } from "react-native";

import { useFuelStore } from "@/features/fuel/fuel-store";
import { useMealLogDetail } from "@/features/fuel/MealLogDetail";
import { openLogMeal } from "@/features/fuel/open-scan";
import { Enter, Txt } from "@/ui/kit";

import { CalorieChart } from "./CalorieChart";
import { useHistoryStore } from "./history-store";
import { HubEmpty } from "./HubParts";
import { KpiRow, MacroAdherence } from "./KpiRow";
import { RecentMeals } from "./RecentMeals";

/**
 * History → Meals: the nutrition history as it was (average with its bars, two tiles, macros,
 * recent meals), now one filter of the hub (spec r6-discoverability §5). An empty window is
 * Volt resting with `No meals yet` and `Log a meal`.
 */
export const MealsHistory = () => {
  const range = useHistoryStore((s) => s.range);
  const days = useHistoryStore((s) => s.days);
  const kpis = useHistoryStore((s) => s.kpis);
  const macros = useHistoryStore((s) => s.macros);
  const hasData = useHistoryStore((s) => s.hasData);
  const loading = useHistoryStore((s) => s.loading);
  const error = useHistoryStore((s) => s.error);
  const meals = useHistoryStore((s) => s.meals);
  const mealsCursor = useHistoryStore((s) => s.mealsCursor);
  const mealsExpanded = useHistoryStore((s) => s.mealsExpanded);
  const expandMeals = useHistoryStore((s) => s.expandMeals);
  const proteinTarget = useFuelStore((s) => s.proteinTarget);
  const carbsTarget = useFuelStore((s) => s.carbsTarget);
  const fatTarget = useFuelStore((s) => s.fatTarget);
  const mealDetail = useMealLogDetail();
  const empty = !hasData && !loading;

  return (
    <>
      {error ? (
        <View accessible accessibilityRole="alert">
          <Txt role="bodySm" ink="danger">
            {error}
          </Txt>
        </View>
      ) : null}

      {empty ? (
        <HubEmpty tab="meals" onAction={openLogMeal} />
      ) : (
        <>
          <Enter index={1}>
            <CalorieChart days={days} range={range} kpis={kpis} hasData={hasData} />
          </Enter>
          <Enter index={2}>
            <KpiRow kpis={kpis} proteinAvg={macros.proteinG} />
          </Enter>
          <Enter index={3}>
            <MacroAdherence averages={macros} proteinTarget={proteinTarget} carbsTarget={carbsTarget} fatTarget={fatTarget} />
          </Enter>
        </>
      )}

      {empty && meals.length === 0 ? null : (
        <Enter index={4}>
          <RecentMeals
            meals={meals}
            expanded={mealsExpanded}
            hasMore={mealsCursor !== null}
            onSeeAll={() => void expandMeals()}
            onPressMeal={mealDetail.open}
            onLog={openLogMeal}
          />
        </Enter>
      )}
      {mealDetail.sheet}
    </>
  );
};
