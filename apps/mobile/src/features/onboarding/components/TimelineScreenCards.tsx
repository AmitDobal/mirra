import { StyleSheet, Text, View } from "react-native";

import { goalCopy } from "@/content/goal";
import { AnimatedGoalChart } from "@/features/goal/chart/AnimatedGoalChart";
import { GoalChart } from "@/features/goal/chart/GoalChart";
import { color, font, radius, space, type } from "@/theme/tokens";
import { CapsLabel } from "@/ui";

import { ROW_REVEAL, rowRevealDelays } from "../reveal-motion";
import type { TimelineV3 } from "../timeline-mode";
import type { TimelineMilestoneRow, TimelineView } from "../timeline-view";
import { RevealRise } from "./RevealRise";

const c = goalCopy.onboarding;

/** S43c path card (lose / build): 220 pt, the projection draws in (reduced motion: final). */
export const TimelinePathCard = ({ t, reducedMotion }: { readonly t: TimelineV3; readonly reducedMotion: boolean }) =>
  t.view.chart && t.ends ? (
    <View style={[styles.card, styles.pathCard]}>
      <AnimatedGoalChart
        data={t.view.chart.data}
        etaWeeks={t.view.chart.etaWeeks}
        startLabel={t.ends.start}
        endLabel={t.ends.end}
        height={180}
        reducedMotion={reducedMotion}
        accessibilityLabel={t.view.chart.a11y}
      />
    </View>
  ) : null;

/** S43b recomp hold card: title + band, plain `GoalChart`, three stat columns; rises in. */
export const TimelineChartCard = ({ view, reducedMotion }: { readonly view: TimelineView; readonly reducedMotion: boolean }) => (
  <RevealRise delay={rowRevealDelays(reducedMotion, 1)?.[0]} durationMs={ROW_REVEAL.ms} rise={ROW_REVEAL.rise}>
    <View style={[styles.card, styles.chartCard]}>
      <View style={styles.between}>
        <CapsLabel>{c.chartTitle}</CapsLabel>
        <Text style={styles.pace}>{view.paceLine}</Text>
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
        {view.stats.map((s, i) => (
          <View key={s.label} style={[styles.stat, i > 0 && styles.statDivider]}>
            <CapsLabel>{s.label}</CapsLabel>
            <Text style={styles.statValue}>{s.value}</Text>
          </View>
        ))}
      </View>
    </View>
  </RevealRise>
);

type MilestonesProps = { readonly rows: readonly TimelineMilestoneRow[]; readonly reducedMotion: boolean };

/** S43b milestones: hollow lavender dots joined by a hairline, lime dot last; rows stagger in. */
export const TimelineMilestones = ({ rows, reducedMotion }: MilestonesProps) => {
  const delays = rowRevealDelays(reducedMotion, rows.length);
  return (
    <View style={styles.section}>
      <CapsLabel>{c.milestonesTitle}</CapsLabel>
      <View style={[styles.card, styles.listCard]}>
        {rows.length > 1 ? <View style={styles.connector} /> : null}
        {rows.map((m, i) => (
          <RevealRise key={m.id} delay={delays?.[i]} durationMs={ROW_REVEAL.ms} rise={ROW_REVEAL.rise}>
            <View style={[styles.row, i > 0 && styles.rowDivider]}>
              <View style={styles.rowLeft}>
                <View style={[styles.dot, m.final ? styles.dotFinal : styles.dotOpen]} />
                <View style={styles.shrink}>
                  <Text style={styles.rowTitle}>{m.title}</Text>
                  {m.detail ? <Text style={styles.rowDetail}>{m.detail}</Text> : null}
                </View>
              </View>
              {m.date ? <Text style={styles.rowDate}>{m.date}</Text> : null}
            </View>
          </RevealRise>
        ))}
      </View>
    </View>
  );
};

const body = { fontFamily: font.body, fontSize: type.bodyMd.size, lineHeight: type.bodyMd.line } as const;
const label12 = { fontFamily: font.label, fontSize: type.bodySm.size, lineHeight: type.bodySm.line } as const;

const styles = StyleSheet.create({
  card: {
    backgroundColor: color.surfaceContainerLow,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
  },
  pathCard: { marginTop: space.lg, height: 220, padding: space.lg, justifyContent: "center" },
  chartCard: { marginTop: space.lg, padding: space.md },
  between: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.sm },
  pace: { ...label12, color: color.secondary },
  chart: { marginTop: 12 },
  stats: {
    flexDirection: "row",
    marginTop: space.md,
    paddingTop: space.md,
    borderTopWidth: 1,
    borderTopColor: color.surfaceContainerHigh,
  },
  stat: { flex: 1, alignItems: "center", paddingHorizontal: space.xs },
  statDivider: { borderLeftWidth: 1, borderLeftColor: color.outlineVariant },
  statValue: {
    marginTop: space.xs,
    textAlign: "center",
    fontFamily: font.label,
    fontSize: type.headlineSm.size,
    lineHeight: type.headlineSm.line,
    color: color.onSurface,
  },
  section: { marginTop: space.lg },
  listCard: { marginTop: 12, paddingHorizontal: space.md, paddingVertical: space.xs },
  connector: {
    position: "absolute",
    left: space.md + 4.5,
    top: 30,
    bottom: 30,
    width: 1,
    backgroundColor: color.outlineVariant,
  },
  row: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.sm },
  rowDivider: { borderTopWidth: 1, borderTopColor: color.surfaceContainerHigh },
  rowLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 14 },
  shrink: { flexShrink: 1 },
  dot: { width: 10, height: 10, borderRadius: radius.full },
  dotOpen: { borderWidth: 1, borderColor: color.secondary, backgroundColor: color.surfaceContainerLow },
  dotFinal: { backgroundColor: color.primaryContainer },
  rowTitle: { ...body, color: color.onSurface },
  rowDetail: { fontFamily: font.body, fontSize: type.bodySm.size, lineHeight: type.bodySm.line, color: color.onSurfaceVariant },
  rowDate: { ...label12, color: color.onSurface },
});
