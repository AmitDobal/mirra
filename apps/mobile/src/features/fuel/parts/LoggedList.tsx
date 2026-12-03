import { useIsFocused } from "expo-router";
import { Utensils } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { FUEL } from "@/content/fuel";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Button, Card, Enter, ListRow, Txt, Volt } from "@/ui/kit";

import type { LocalMeal } from "../fuel-store";

type Props = {
  readonly meals: readonly LocalMeal[];
  readonly onOpen: (meal: LocalMeal) => void;
  readonly onActions: (meal: LocalMeal) => void;
  readonly onSnap: () => void;
};

const Thumb = () => (
  <View style={styles.thumb}>
    <Utensils size={20} color={tone.textMuted} />
  </View>
);

/** Empty day: Volt, one line, one button (spec §4.7). Volt stops breathing off-screen. */
const Empty = ({ onSnap }: { readonly onSnap: () => void }) => {
  const focused = useIsFocused();
  return (
    <Card>
      <View style={styles.empty}>
        <Volt pose="idle" size={72} paused={!focused} />
        <Txt role="subhead" header center>
          {FUEL.emptyMeals}
        </Txt>
        <Button variant="secondary" size="md" inline label={FUEL.snapOne} onPress={onSnap} style={styles.center} />
      </View>
    </Card>
  );
};

/**
 * Logged meals (spec §7.3 Fuel): same-height rows, name + `Lunch · 12:30`, kcal on the right.
 * A new meal rises in at the top; only the first six rows animate. Long press = edit / delete.
 */
export const LoggedList = ({ meals, onOpen, onActions, onSnap }: Props) => (
  <View style={styles.group}>
    <View style={styles.head}>
      <Txt role="heading" header style={styles.flex}>
        {FUEL.logged}
      </Txt>
      {meals.length > 0 ? (
        <Txt role="subhead" ink="muted">
          {meals.length}
        </Txt>
      ) : null}
    </View>
    {meals.length === 0 ? (
      <Empty onSnap={onSnap} />
    ) : (
      meals.map((meal, i) => (
        <Enter key={meal.id} index={i}>
          <ListRow
            leading={<Thumb />}
            title={meal.name}
            sub={`${meal.slot} · ${meal.time} · ${Math.round(meal.proteinG)} g protein`}
            trailing={
              <Txt role="subhead" numberOfLines={1}>
                {Math.round(meal.calories).toLocaleString("en-US")} kcal
              </Txt>
            }
            accessibilityLabel={`${meal.name}, ${meal.calories} kcal`}
            accessibilityHint="Opens details. Long press to edit or delete"
            onPress={() => onOpen(meal)}
            onLongPress={() => onActions(meal)}
          />
        </Enter>
      ))
    )}
  </View>
);

const styles = StyleSheet.create({
  group: { gap: layout.gutter },
  head: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  flex: { flex: 1 },
  thumb: {
    width: layout.control,
    height: layout.control,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.thumb,
    backgroundColor: tone.cardRaised,
  },
  empty: { alignItems: "center", gap: grid.x3, paddingVertical: grid.x2 },
  center: { alignSelf: "center" },
});
