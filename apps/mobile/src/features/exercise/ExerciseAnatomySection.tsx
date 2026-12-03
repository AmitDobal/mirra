import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { EXERCISE_DETAIL as T } from "@/content/exercise-detail";
import { AnatomyPair, type AnatomyMode } from "@/features/anatomy";
import { grid, radii, tone } from "@/theme/r5";
import { Card, Txt } from "@/ui/kit";

import { useProfileSex } from "./body-map/use-profile-sex";
import { anatomyLegend, type LegendItem } from "./detail-model";
import type { ResolvedMuscles } from "./exercise-muscles";

const FIGURE_PT = 176;
const DOT = 10;

type Props = {
  /** Resolved muscles (plan / server / catalog). Empty hides the card. */
  readonly muscles: ResolvedMuscles;
};

/** Anatomy card: front + back figures (lime primary, lilac secondary) over a % legend. */
export const ExerciseAnatomySection = ({ muscles }: Props) => {
  const sex = useProfileSex();
  const mode = useMemo<AnatomyMode>(() => ({ kind: "focus", muscles: muscles.focus }), [muscles.focus]);
  const legend = useMemo(() => anatomyLegend(muscles), [muscles]);
  if (muscles.focus.length === 0) return null;
  const summary = legend.map((l) => `${l.label} ${l.pct}%`).join(", ");

  return (
    <Card>
      <View accessible accessibilityLabel={summary ? `${T.musclesWorked}: ${summary}` : T.musclesWorked} style={styles.body}>
        <AnatomyPair
          sex={sex === "female" ? "female" : "male"}
          mode={mode}
          height={FIGURE_PT}
          captions={false}
          style={styles.figures}
        />
        {legend.length ? (
          <View style={styles.legend}>
            {legend.map((l) => (
              <LegendItemView key={l.label} item={l} />
            ))}
          </View>
        ) : null}
      </View>
    </Card>
  );
};

/** A legend entry is a label, not a control: dot + text, no pill, so it cannot be mistaken for a chip. */
const LegendItemView = ({ item }: { readonly item: LegendItem }) => (
  <View style={styles.item}>
    <View style={[styles.dot, { backgroundColor: item.role === "primary" ? tone.accent : tone.accent2 }]} />
    <Txt role="bodySm" ink="body" numberOfLines={1}>
      {`${item.label} ${item.pct}%`}
    </Txt>
  </View>
);

const styles = StyleSheet.create({
  body: { alignItems: "center", gap: grid.x4 },
  figures: { alignSelf: "stretch", paddingTop: 0 },
  legend: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", columnGap: grid.x4, rowGap: grid.x2 },
  item: { flexDirection: "row", alignItems: "center", gap: grid.x2 },
  dot: { width: DOT, height: DOT, borderRadius: radii.pill },
});
