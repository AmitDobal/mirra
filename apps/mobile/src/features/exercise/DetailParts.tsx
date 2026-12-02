import { Play, Plus } from "lucide-react-native";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { EXERCISE_DETAIL as T } from "@/content/exercise-detail";
import { color, font, radius, space, type } from "@/theme/tokens";
import { InfoButton, PressCard } from "@/ui/visual";

import type { Metric } from "./detail-model";

/** s62 prescription strip: four big numbers, caps labels, hairline dividers. */
export const PrescriptionStrip = ({ metrics }: { readonly metrics: readonly Metric[] }) => (
  <View style={styles.strip} accessible accessibilityLabel={metrics.map((m) => `${m.value} ${m.label}`).join(", ")}>
    {metrics.map((m, i) => (
      <View key={m.label} style={[styles.metric, i > 0 ? styles.divider : null]}>
        <Text style={styles.metricValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {m.value}
        </Text>
        <Text style={styles.metricLabel} numberOfLines={1}>
          {m.label.toUpperCase()}
        </Text>
      </View>
    ))}
  </View>
);

type HowToProps = {
  /** ≤6-word lines from `howToSteps`. Empty hides the section. */
  readonly steps: readonly string[];
  /** Coach form cue, behind the `(i)` next to the title. */
  readonly cue: string;
};

/** s62 "How to": title (+ cue `(i)`) over a horizontal rail of numbered step cards. */
export const HowToRail = ({ steps, cue }: HowToProps) => {
  if (steps.length === 0) return null;
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {T.howTo}
        </Text>
        {cue ? <InfoButton text={cue} accessibilityLabel={T.cueLabel} /> : null}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.rail}
        contentContainerStyle={styles.railContent}
      >
        {steps.map((s, i) => (
          <View key={`${i}-${s}`} style={styles.step} accessible accessibilityLabel={`Step ${i + 1}: ${s}`}>
            <View style={styles.stepNum}>
              <Text style={styles.stepNumText}>{i + 1}</Text>
            </View>
            <Text style={styles.stepText} numberOfLines={3}>
              {s}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

type DockProps = {
  /** In-session lift: Swap + Start lift. Library lift: Add to session. */
  readonly inSession: boolean;
  readonly onSwap: () => void;
  readonly onStart: () => void;
  readonly onAdd: () => void;
};

/** s62 sticky dock row: outline `Swap` (30%) + lime `Start lift` (70%), or one lime add pill. */
export const DetailDock = ({ inSession, onSwap, onStart, onAdd }: DockProps) =>
  inSession ? (
    <View style={styles.dockRow}>
      <PressCard accessibilityLabel={T.swap} onPress={onSwap} outerStyle={styles.swapOuter} style={[styles.btn, styles.swap]}>
        <Text style={[styles.btnText, styles.swapText]}>{T.swap}</Text>
      </PressCard>
      <PressCard accessibilityLabel={T.startLift} onPress={onStart} outerStyle={styles.startOuter} style={[styles.btn, styles.lime]}>
        <Play size={20} color={color.onPrimaryFixed} fill={color.onPrimaryFixed} />
        <Text style={styles.btnText}>{T.startLift}</Text>
      </PressCard>
    </View>
  ) : (
    <View style={styles.dockRow}>
      <PressCard accessibilityLabel={T.addToSession} onPress={onAdd} outerStyle={styles.flex1} style={[styles.btn, styles.lime]}>
        <Plus size={20} color={color.onPrimaryFixed} />
        <Text style={styles.btnText}>{T.addToSession}</Text>
      </PressCard>
    </View>
  );

const card = {
  borderRadius: radius.md,
  borderWidth: 1,
  borderColor: color.surfaceContainerHigh,
  backgroundColor: color.surfaceContainerLow,
} as const;

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  strip: { ...card, height: 96, flexDirection: "row", alignItems: "center", paddingVertical: space.sm },
  metric: { flex: 1, height: "100%", alignItems: "center", justifyContent: "center", paddingHorizontal: space.xs },
  divider: { borderLeftWidth: 1, borderLeftColor: color.surfaceContainerHigh },
  metricValue: {
    fontFamily: font.display,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: type.displayMetric.tracking * 34,
    color: color.onSurface,
  },
  metricLabel: {
    fontFamily: font.labelBold,
    fontSize: type.labelCaps.size,
    lineHeight: type.labelCaps.line,
    letterSpacing: type.labelCaps.tracking * type.labelCaps.size,
    color: color.outline,
  },
  section: { gap: 12 },
  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: {
    fontFamily: font.headlineSemi,
    fontSize: type.headlineMd.size,
    lineHeight: type.headlineMd.line,
    letterSpacing: type.headlineMd.tracking * type.headlineMd.size,
    color: color.onSurface,
  },
  rail: { marginHorizontal: -space.margin },
  railContent: { gap: 12, paddingHorizontal: space.margin },
  step: { ...card, width: 180, height: 110, padding: space.md, justifyContent: "space-between" },
  stepNum: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.primaryFixed,
  },
  stepNumText: { fontFamily: font.labelBold, fontSize: type.labelLg.size, color: color.onPrimaryFixed },
  stepText: { fontFamily: font.body, fontSize: type.bodyMd.size, lineHeight: 18, color: color.onSurface },
  dockRow: { flexDirection: "row", gap: 12 },
  swapOuter: { flex: 3 },
  startOuter: { flex: 7 },
  btn: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    borderRadius: radius.full,
  },
  swap: { borderWidth: 1.5, borderColor: color.surfaceContainerHigh, backgroundColor: color.surfaceContainerLowest },
  lime: {
    backgroundColor: color.primaryFixed,
    shadowColor: color.primaryFixed,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
  btnText: {
    fontFamily: font.labelBold,
    fontSize: type.labelLg.size,
    lineHeight: type.labelLg.line,
    letterSpacing: type.labelLg.tracking * type.labelLg.size,
    color: color.onPrimaryFixed,
  },
  swapText: { color: color.onSurface },
});
