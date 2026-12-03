import { Utensils } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { HISTORY } from "@/content/history";
import type { Meal } from "@/lib/api";
import { formatLocalDateTime } from "@/lib/datetime";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Button, Card, ListRow, Txt } from "@/ui/kit";

type Props = {
  readonly meals: readonly Meal[];
  readonly expanded: boolean;
  readonly hasMore: boolean;
  readonly onSeeAll: () => void;
  readonly onPressMeal: (meal: Meal) => void;
  readonly onLog: () => void;
};

/**
 * Newest logged meals as same-height rows (`GET /v1/meals`): name, when, kcal. A meal with
 * no kcal reads `Not set`, never `N/A`. `See all` loads the rest under the list.
 */
export const RecentMeals = ({ meals, expanded, hasMore, onSeeAll, onPressMeal, onLog }: Props) => (
  <View style={styles.group}>
    <Txt role="heading" header>
      {HISTORY.meals}
    </Txt>
    {meals.length === 0 ? (
      <Card>
        <View style={styles.empty}>
          <Txt role="subhead">{HISTORY.emptyMeals}</Txt>
          <Button variant="secondary" size="md" label={HISTORY.snapOne} onPress={onLog} />
        </View>
      </Card>
    ) : (
      meals.map((m) => {
        const kcal = m.kcal > 0 ? `${m.kcal.toLocaleString("en-US")} kcal` : "Not set";
        return (
          <ListRow
            key={m.id}
            leading={
              <View style={styles.icon}>
                <Utensils size={20} color={tone.textMuted} />
              </View>
            }
            title={m.name}
            sub={formatLocalDateTime(m.eatenAt)}
            trailing={
              <Txt role="subhead" ink={m.kcal > 0 ? "strong" : "muted"} numberOfLines={1}>
                {kcal}
              </Txt>
            }
            accessibilityLabel={`${m.name}, ${kcal}. Opens details`}
            onPress={() => onPressMeal(m)}
          />
        );
      })
    )}
    {!expanded && hasMore && meals.length > 0 ? (
      <Button variant="ghost" size="md" label={HISTORY.all} accessibilityLabel="See all meals" onPress={onSeeAll} />
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  group: { gap: layout.gutter },
  empty: { gap: grid.x3 },
  icon: {
    width: layout.control,
    height: layout.control,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.thumb,
    backgroundColor: tone.cardRaised,
  },
});
