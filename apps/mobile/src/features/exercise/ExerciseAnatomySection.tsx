import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

import { EXERCISE_DETAIL as T } from "@/content/exercise-detail";
import { AnatomyPair, type AnatomyMode } from "@/features/anatomy";
import { color, font, radius, space, type } from "@/theme/tokens";

import { useProfileSex } from "./body-map/use-profile-sex";
import { anatomyLegend, type LegendItem } from "./detail-model";
import type { ResolvedMuscles } from "./exercise-muscles";

/** s62 figure height (`h-44`). */
const FIGURE_PT = 176;

type Props = {
  /** Resolved muscles (plan / server / catalog). Empty hides the card. */
  readonly muscles: ResolvedMuscles;
};

/** s62 anatomy card: front + back figures (lime primary, lavender secondary) over a % legend. */
export const ExerciseAnatomySection = ({ muscles }: Props) => {
  const sex = useProfileSex();
  const mode = useMemo<AnatomyMode>(() => ({ kind: "focus", muscles: muscles.focus }), [muscles.focus]);
  const legend = useMemo(() => anatomyLegend(muscles), [muscles]);
  if (muscles.focus.length === 0) return null;
  const summary = legend.map((l) => `${l.label} ${l.pct}%`).join(", ");

  return (
    <View style={styles.card} accessible accessibilityLabel={summary ? `${T.musclesWorked}: ${summary}` : T.musclesWorked}>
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
            <LegendChip key={l.label} item={l} />
          ))}
        </View>
      ) : null}
    </View>
  );
};

const LegendChip = ({ item }: { readonly item: LegendItem }) => (
  <View style={styles.chip}>
    <View style={[styles.dot, item.role === "primary" ? styles.dotPrimary : styles.dotSecondary]} />
    <Text style={styles.chipText} numberOfLines={1}>
      {`${item.label} ${item.pct}%`}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  figures: { alignSelf: "stretch", paddingTop: 0 },
  legend: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 12 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: color.surfaceContainerHighest,
    backgroundColor: color.surfaceContainerHigh,
  },
  dot: { width: 10, height: 10, borderRadius: radius.full },
  dotPrimary: { backgroundColor: color.primaryFixed },
  dotSecondary: { backgroundColor: color.secondary },
  chipText: {
    fontFamily: font.label,
    fontSize: type.labelMd.size,
    lineHeight: type.labelMd.line,
    letterSpacing: type.labelMd.tracking * type.labelMd.size,
    color: color.onSurface,
  },
});
