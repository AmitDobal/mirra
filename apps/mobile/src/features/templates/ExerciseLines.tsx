import type { TemplateExercise } from "@mirra/contracts";
import { StyleSheet, View } from "react-native";

import { MY_WORKOUTS } from "@/content/templates";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Tag, Txt } from "@/ui/kit";

import { rowLine } from "./template-view";

type Row = Pick<
  TemplateExercise,
  "id" | "name" | "sets" | "repsMin" | "repsMax" | "restSec" | "scoring" | "missing" | "note"
>;

type Props = {
  readonly rows: readonly Row[];
  /** `ink` on a lime card (draft), default on dark surfaces (detail sheet). */
  readonly surface?: "dark" | "raised";
};

/**
 * Read-only lift list (detail sheet and the Volt draft card): order number, name, one dose
 * line. A lift that left the library is dimmed and tagged `Not available`.
 */
export const ExerciseLines = ({ rows, surface = "dark" }: Props) => (
  <View style={styles.list}>
    {rows.map((r, i) => (
      <View
        key={r.id}
        accessible
        accessibilityLabel={`${i + 1}. ${r.name}, ${r.missing ? MY_WORKOUTS.notAvailable : rowLine(r)}`}
        style={[styles.row, r.missing ? styles.missing : null]}
      >
        <View style={[styles.order, surface === "raised" ? styles.orderRaised : null]}>
          <Txt role="buttonSm" ink="strong">
            {i + 1}
          </Txt>
        </View>
        <View style={styles.copy}>
          <Txt role="subhead" numberOfLines={1}>
            {r.name}
          </Txt>
          <Txt role="bodySm" ink="muted" numberOfLines={1}>
            {rowLine(r)}
          </Txt>
          {r.note ? (
            <Txt role="bodySm" ink="body" numberOfLines={2}>
              {r.note}
            </Txt>
          ) : null}
        </View>
        {r.missing ? <Tag label={MY_WORKOUTS.notAvailable} /> : null}
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  list: { gap: grid.x3 },
  row: { minHeight: layout.tapMin, flexDirection: "row", alignItems: "center", gap: grid.x3 },
  missing: { opacity: 0.5 },
  order: {
    width: grid.x8,
    height: grid.x8,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  orderRaised: { backgroundColor: tone.field },
  copy: { minWidth: 0, flex: 1, gap: 2 },
});
