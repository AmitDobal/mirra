import { Play, Plus } from "lucide-react-native";
import { memo } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { EXERCISE_DETAIL as T } from "@/content/exercise-detail";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Button, Card, Txt, buttonInk } from "@/ui/kit";
import { InfoButton } from "@/ui/visual";

import type { Metric } from "./detail-model";

/** Prescription strip: up to four big numbers with caps labels. A missing value has no column. */
export const PrescriptionStrip = memo(({ metrics }: { readonly metrics: readonly Metric[] }) => (
  <Card style={styles.strip}>
    <View style={styles.stripRow} accessible accessibilityLabel={metrics.map((m) => `${m.value} ${m.label}`).join(", ")}>
      {metrics.map((m) => (
        <View key={m.label} style={styles.metric}>
          <Txt role="metric" ink="strong" numberOfLines={1} fit>
            {m.value}
          </Txt>
          <Txt role="label" ink="muted" numberOfLines={1}>
            {m.label}
          </Txt>
        </View>
      ))}
    </View>
  </Card>
));
PrescriptionStrip.displayName = "PrescriptionStrip";

type HowToProps = {
  /** ≤6-word lines from `howToSteps`. Empty hides the section. */
  readonly steps: readonly string[];
  /** Coach form cue, behind the `(i)` next to the title. */
  readonly cue: string;
};

/** "How to": title (+ cue `(i)`) over a rail of numbered step cards (40% of the next one shows). */
export const HowToRail = memo(({ steps, cue }: HowToProps) => {
  if (steps.length === 0) return null;
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Txt role="heading" header>
          {T.howTo}
        </Txt>
        {cue ? <InfoButton text={cue} accessibilityLabel={T.cueLabel} /> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.rail} contentContainerStyle={styles.railContent}>
        {steps.map((s, i) => (
          <View key={`${i}-${s}`} style={styles.step} accessible accessibilityLabel={`Step ${i + 1}: ${s}`}>
            <View style={styles.stepNum}>
              <Txt role="buttonSm" ink="strong">
                {i + 1}
              </Txt>
            </View>
            <Txt role="bodySm" ink="body" numberOfLines={3}>
              {s}
            </Txt>
          </View>
        ))}
      </ScrollView>
    </View>
  );
});
HowToRail.displayName = "HowToRail";

type DockProps = {
  /** In-session lift: Start lift + Swap. Library lift: Add to session. */
  readonly inSession: boolean;
  readonly onSwap: () => void;
  readonly onStart: () => void;
  readonly onAdd: () => void;
};

/** Sticky zone: one lime action; an in-session lift adds a second, quieter choice beside it. */
export const DetailDock = memo(({ inSession, onSwap, onStart, onAdd }: DockProps) =>
  inSession ? (
    <View style={styles.dockRow}>
      <Button variant="secondary" label={T.swap} onPress={onSwap} style={styles.swap} />
      <Button
        label={T.startLift}
        onPress={onStart}
        iconLeading
        icon={<Play size={18} color={buttonInk("primary")} fill={buttonInk("primary")} />}
        style={styles.start}
      />
    </View>
  ) : (
    <Button label={T.addToSession} onPress={onAdd} iconLeading icon={<Plus size={20} color={buttonInk("primary")} />} />
  ),
);
DetailDock.displayName = "DetailDock";

const styles = StyleSheet.create({
  strip: { paddingHorizontal: grid.x2 },
  stripRow: { flexDirection: "row" },
  metric: { minWidth: 0, flex: 1, alignItems: "center", gap: grid.x1, paddingHorizontal: grid.x1 },
  section: { gap: layout.gutter },
  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: layout.tapMin },
  rail: { marginHorizontal: -layout.margin },
  railContent: { gap: layout.gutter, paddingHorizontal: layout.margin },
  step: {
    width: 168,
    minHeight: 124,
    gap: grid.x3,
    padding: grid.x4,
    borderRadius: radii.tile,
    backgroundColor: tone.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: tone.hairline,
  },
  stepNum: {
    width: grid.x8,
    height: grid.x8,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tone.cardRaised,
  },
  dockRow: { flexDirection: "row", gap: layout.gutter },
  swap: { flex: 3, alignSelf: "auto" },
  start: { flex: 7, alignSelf: "auto" },
});
