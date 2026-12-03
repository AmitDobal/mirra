import { router } from "expo-router";
import { ChevronRight, Target } from "lucide-react-native";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { goalCopy } from "@/content/goal";
import { goalCompact } from "@/features/goal/goal-v3";
import { GoalStatusPill } from "@/features/goal/GoalStatusPill";
import { useGoalView } from "@/features/goal/use-goal-view";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Card, Txt } from "@/ui/kit";

const c = goalCopy.card;
const openGoal = () => router.push("/goal");

type Props = {
  readonly style?: StyleProp<ViewStyle>;
  /** Kept for callers; every variant is the one r5 row now. */
  readonly variant?: "card" | "tile" | "row";
};

/**
 * Goal row that opens `/goal` (Progress and You): target icon, `75 kg · Feb 18`, and the
 * status tag on its own line under the text, so a long status never squeezes the date.
 * Hidden for users without a goal plan; says `Loading your timeline` while it loads.
 */
export const GoalTimelineCard = ({ style }: Props) => {
  const { view, status, data } = useGoalView();
  if (view.layout === "empty" && status !== "loading") return null;
  const loading = view.layout === "empty";
  const compact = goalCompact(data, view);
  const a11y = loading ? c.loading : `${c.title}. ${compact.line}. ${view.status.label}`;

  return (
    <Card onPress={loading ? undefined : openGoal} accessibilityLabel={a11y} style={style}>
      <View style={styles.row}>
        <View style={styles.icon}>
          <Target size={22} color={tone.accent2} />
        </View>
        <View style={styles.copy}>
          <Txt role="subhead" numberOfLines={1}>
            {loading ? c.loading : compact.line}
          </Txt>
          {loading ? null : (
            <View style={styles.tag}>
              <GoalStatusPill label={view.status.label} tone={view.status.tone} />
            </View>
          )}
        </View>
        {loading ? null : <ChevronRight size={20} color={tone.textMuted} />}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  copy: { minWidth: 0, flex: 1, gap: grid.x2 },
  tag: { flexDirection: "row" },
  icon: {
    width: layout.control,
    height: layout.control,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
});
