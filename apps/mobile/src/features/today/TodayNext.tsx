import { Check, ChevronRight, Minus, TriangleAlert } from "lucide-react-native";
import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import type { AccountabilityScenario, DailyGoal, GoalStatus, NextAction } from "@/lib/api";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Button, Card, Tag, Txt } from "@/ui/kit";
import { useCheckPop } from "@/ui/motion/micro";

/** Plain words for the server's scenario (copy rule C-4). */
const SCENARIO_LABEL: Record<AccountabilityScenario, string> = {
  OVER_KCAL: "Over target",
  UNDER_PROTEIN: "More protein",
  MISSED_LIFT: "Missed lift",
  UNDER_EATING: "Eat more",
  ON_TRACK: "On track",
  STREAK_BREAK: "Streak at risk",
  LOW_READINESS: "Go easy",
};

type NextProps = {
  readonly next: NextAction | null;
  readonly scenario: AccountabilityScenario;
  readonly onPress: (next: NextAction) => void;
};

/**
 * The next thing after the workout (meal, protein, check-in). A dark card with a secondary
 * button: the lime hero stays the only lime block on Today (audit A-11).
 */
export const NextStepCard = memo(({ next, scenario, onPress }: NextProps) => (
  <Card>
    <View style={styles.stack}>
      <View style={styles.tagRow}>
        <Tag tone={next?.tone === "good" || !next ? "lime" : "neutral"} label={next ? SCENARIO_LABEL[scenario] : "All done"} />
      </View>
      <Txt role="heading" header numberOfLines={2}>
        {next?.title ?? "Today is handled"}
      </Txt>
      <Txt role="bodySm" ink="muted" numberOfLines={3}>
        {next?.reason ?? "Every goal is done. Recover well"}
      </Txt>
      {next ? <Button variant="secondary" size="md" label={next.ctaLabel} onPress={() => onPress(next)} /> : null}
    </View>
  </Card>
));
NextStepCard.displayName = "NextStepCard";

const metricText = (metric: NonNullable<DailyGoal["metric"]>): string => {
  const round = (n: number) => (Math.round(n * 10) / 10).toLocaleString("en-US");
  return `${round(metric.current)} of ${round(metric.target)} ${metric.label}`;
};

const STATUS_WORD: Record<GoalStatus, string> = { pending: "to do", done: "done", over: "over", skipped: "skipped" };

const Mark = ({ status }: { status: GoalStatus }) => {
  const pop = useCheckPop(status === "done");
  if (status === "done") {
    return (
      <Animated.View style={[styles.mark, styles.markDone, pop]}>
        <Check size={16} color={tone.onAccent} strokeWidth={3} />
      </Animated.View>
    );
  }
  return (
    <View style={[styles.mark, styles.markOpen]}>
      {status === "over" ? <TriangleAlert size={14} color={tone.danger} /> : null}
      {status === "skipped" ? <Minus size={14} color={tone.textMuted} /> : null}
    </View>
  );
};

const GoalRow = memo(({ goal, onPress }: { goal: DailyGoal; onPress: (goal: DailyGoal) => void }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={`${goal.title}, ${STATUS_WORD[goal.status]}`}
    onPress={() => onPress(goal)}
    style={({ pressed }) => [styles.goal, pressed ? styles.pressed : null]}
  >
    <Mark status={goal.status} />
    <View style={styles.copy}>
      <Txt role="subhead" ink={goal.status === "skipped" ? "muted" : "strong"} numberOfLines={1}>
        {goal.title}
      </Txt>
      {goal.metric || goal.subtitle ? (
        <Txt role="bodySm" ink="muted" numberOfLines={1}>
          {goal.metric ? metricText(goal.metric) : goal.subtitle}
        </Txt>
      ) : null}
    </View>
    <ChevronRight size={20} color={tone.textMuted} />
  </Pressable>
));
GoalRow.displayName = "GoalRow";

type ListProps = {
  readonly goals: readonly DailyGoal[];
  readonly onPress: (goal: DailyGoal) => void;
};

/** Today's checklist. A goal that turns done pops its check once (motion follows the event). */
export const GoalChecklist = memo(({ goals, onPress }: ListProps) => {
  if (goals.length === 0) return null;
  const done = goals.filter((g) => g.status === "done").length;
  return (
    <View style={styles.list}>
      <View style={styles.listHead}>
        <Txt role="heading" header style={styles.copy}>
          Checklist
        </Txt>
        <Txt role="bodySm" ink="muted">
          {done} of {goals.length} done
        </Txt>
      </View>
      <Card style={styles.flush}>
        {goals.map((goal) => (
          <GoalRow key={goal.id} goal={goal} onPress={onPress} />
        ))}
      </Card>
    </View>
  );
});
GoalChecklist.displayName = "GoalChecklist";

/** Shown only when `/v1/today/actions` failed: what happened + what to do (copy rule C-7). */
export const NextStepError = memo(({ onRetry }: { onRetry: () => void }) => (
  <Card>
    <View style={styles.stack}>
      <Txt role="subhead" ink="strong">
        Could not load your checklist
      </Txt>
      <Button variant="secondary" size="md" label="Try again" accessibilityLabel="Retry loading next action" onPress={onRetry} />
    </View>
  </Card>
));
NextStepError.displayName = "NextStepError";

const MARK = 28;

const styles = StyleSheet.create({
  stack: { gap: grid.x3 },
  tagRow: { flexDirection: "row" },
  list: { gap: grid.x2 },
  listHead: { flexDirection: "row", alignItems: "center", minHeight: layout.tapMin },
  flush: { paddingVertical: grid.x1, paddingHorizontal: 0 },
  goal: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: grid.x3, paddingHorizontal: grid.x4 },
  pressed: { backgroundColor: tone.cardRaised },
  copy: { minWidth: 0, flex: 1 },
  mark: { width: MARK, height: MARK, alignItems: "center", justifyContent: "center", borderRadius: radii.pill },
  markDone: { backgroundColor: tone.accent },
  markOpen: { borderWidth: 2, borderColor: tone.field },
});
