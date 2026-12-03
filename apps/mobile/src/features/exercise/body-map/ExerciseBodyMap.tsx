import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { AnatomyPair, MUSCLE_LABEL, type AnatomyMode, type MuscleRole } from "@/features/anatomy";
import { grid, radii, tone } from "@/theme/r5";
import { Card, Txt } from "@/ui/kit";

import type { CatalogEntry } from "../catalog";
import { focusMusclesFor, type FocusMuscle } from "./catalog-muscles";
import { useProfileSex } from "./use-profile-sex";

type Props = {
  readonly entry: CatalogEntry;
};

const FIGURE_PT = 250;
const DOT = 10;

const namesFor = (muscles: readonly FocusMuscle[], role: MuscleRole) =>
  muscles
    .filter((m) => m.role === role)
    .map((m) => MUSCLE_LABEL[m.id])
    .join(", ");

/** "Muscles worked": anatomy front + back, lime primary, lilac secondary, names under the figures. */
export const ExerciseBodyMap = ({ entry }: Props) => {
  const sex = useProfileSex();
  const focus = useMemo(() => focusMusclesFor(entry.muscles, entry.muscle), [entry]);
  const mode = useMemo<AnatomyMode>(() => ({ kind: "focus", muscles: focus }), [focus]);
  const primary = namesFor(focus, "primary");
  const secondary = namesFor(focus, "secondary");

  return (
    <View style={styles.section}>
      <Txt role="label" ink="muted">
        Muscles worked
      </Txt>
      <Card>
        <View style={styles.body}>
          <AnatomyPair sex={sex === "female" ? "female" : "male"} mode={mode} height={FIGURE_PT} />
          {primary ? <LegendRow role="primary" names={primary} /> : null}
          {secondary ? <LegendRow role="secondary" names={secondary} /> : null}
        </View>
      </Card>
    </View>
  );
};

const LegendRow = ({ role, names }: { readonly role: MuscleRole; readonly names: string }) => (
  <View style={styles.row}>
    <View style={[styles.dot, { backgroundColor: role === "primary" ? tone.accent : tone.accent2 }]} />
    <Txt role="bodySm" ink="strong">
      {role === "primary" ? "Primary" : "Secondary"}
    </Txt>
    <Txt role="bodySm" ink="muted" numberOfLines={1} style={styles.names}>
      {names}
    </Txt>
  </View>
);

const styles = StyleSheet.create({
  section: { gap: grid.x3 },
  body: { gap: grid.x3 },
  row: { flexDirection: "row", alignItems: "center", gap: grid.x2 },
  dot: { width: DOT, height: DOT, borderRadius: radii.pill },
  names: { flex: 1, minWidth: 0 },
});
