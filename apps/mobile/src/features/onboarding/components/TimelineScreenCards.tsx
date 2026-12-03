import { StyleSheet, View } from "react-native";

import { goalCopy } from "@/content/goal";
import { AnimatedGoalChart } from "@/features/goal/chart/AnimatedGoalChart";
import { GoalChart } from "@/features/goal/chart/GoalChart";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Card, Txt } from "@/ui/kit";

import { ROW_REVEAL, rowRevealDelays } from "../reveal-motion";
import type { TimelineV3 } from "../timeline-mode";
import type { TimelineMilestoneRow, TimelineView } from "../timeline-view";
import { RevealRise } from "./RevealRise";

const c = goalCopy.onboarding;
const DOT = 12;

/** Path card (lose / build): the projection draws in (reduced motion: final chart). */
export const TimelinePathCard = ({ t, reducedMotion }: { readonly t: TimelineV3; readonly reducedMotion: boolean }) =>
  t.view.chart && t.ends ? (
    <Card size="hero" style={styles.pathCard}>
      <AnimatedGoalChart
        data={t.view.chart.data}
        etaWeeks={t.view.chart.etaWeeks}
        startLabel={t.ends.start}
        endLabel={t.ends.end}
        height={180}
        reducedMotion={reducedMotion}
        accessibilityLabel={t.view.chart.a11y}
      />
    </Card>
  ) : null;

/** Recomp hold card: title + pace, the band chart, three stat columns; rises in. */
export const TimelineChartCard = ({ view, reducedMotion }: { readonly view: TimelineView; readonly reducedMotion: boolean }) => (
  <RevealRise delay={rowRevealDelays(reducedMotion, 1)?.[0]} durationMs={ROW_REVEAL.ms} rise={ROW_REVEAL.rise}>
    <Card size="hero">
      <View style={styles.between}>
        <Txt role="bodySm" ink="muted">
          {c.chartTitle}
        </Txt>
        <Txt role="bodySm" color={tone.accent2}>
          {view.paceLine}
        </Txt>
      </View>
      {view.chart ? (
        <View style={styles.chart}>
          <GoalChart
            data={view.chart.data}
            variant="onboarding"
            etaWeeks={view.chart.etaWeeks}
            accessibilityLabel={view.chart.a11y}
          />
        </View>
      ) : null}
      <View style={styles.stats}>
        {view.stats.map((s) => (
          <View key={s.label} style={styles.stat}>
            <Txt role="subhead" center numberOfLines={1} fit>
              {s.value}
            </Txt>
            <Txt role="bodySm" ink="muted" center numberOfLines={1}>
              {s.label}
            </Txt>
          </View>
        ))}
      </View>
    </Card>
  </RevealRise>
);

type MilestonesProps = { readonly rows: readonly TimelineMilestoneRow[]; readonly reducedMotion: boolean };

/** Milestones: lilac rings joined by a hairline, a lime dot on the goal; rows stagger in. */
export const TimelineMilestones = ({ rows, reducedMotion }: MilestonesProps) => {
  const delays = rowRevealDelays(reducedMotion, rows.length);
  return (
    <Card size="hero" style={styles.listCard}>
      {rows.length > 1 ? <View style={styles.connector} /> : null}
      {rows.map((m, i) => (
        <RevealRise key={m.id} delay={delays?.[i]} durationMs={ROW_REVEAL.ms} rise={ROW_REVEAL.rise}>
          <View style={styles.row}>
            <View style={[styles.dot, m.final ? styles.dotFinal : styles.dotOpen]} />
            <View style={styles.rowCopy}>
              <Txt role="subhead">{m.title}</Txt>
              {m.detail ? (
                <Txt role="bodySm" ink="muted">
                  {m.detail}
                </Txt>
              ) : null}
            </View>
            {m.date ? (
              <Txt role="bodySm" ink="muted">
                {m.date}
              </Txt>
            ) : null}
          </View>
        </RevealRise>
      ))}
    </Card>
  );
};

const ROW_MIN = 56;

const styles = StyleSheet.create({
  pathCard: { height: 220, justifyContent: "center" },
  between: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: grid.x2 },
  chart: { marginTop: layout.gutter },
  stats: { flexDirection: "row", marginTop: grid.x4, gap: grid.x2 },
  stat: { flex: 1, alignItems: "center" },
  listCard: { paddingVertical: grid.x2 },
  // Runs through the dot centres, from the first row's dot to the last row's.
  connector: {
    position: "absolute",
    left: grid.x5 + DOT / 2 - 1,
    top: grid.x2 + ROW_MIN / 2,
    bottom: grid.x2 + ROW_MIN / 2,
    width: 2,
    backgroundColor: tone.field,
  },
  row: { minHeight: ROW_MIN, flexDirection: "row", alignItems: "center", gap: grid.x3 },
  rowCopy: { flex: 1 },
  dot: { width: DOT, height: DOT, borderRadius: radii.pill },
  dotOpen: { borderWidth: 2, borderColor: tone.accent2, backgroundColor: tone.card },
  dotFinal: { backgroundColor: tone.accent },
});
