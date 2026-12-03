import { StyleSheet } from "react-native";

import { grid, layout, radii, tone } from "@/theme/r5";

/** Swap / add sheet chrome, same parts as the kit `Sheet` (spec §4.6). Result cards come from `ExerciseRow`. */
export const styles = StyleSheet.create({
  flex1: { flex: 1, minWidth: 0 },
  root: { flex: 1, justifyContent: "flex-end" },
  scrim: { backgroundColor: tone.scrim },
  sheet: {
    backgroundColor: tone.card,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    paddingTop: grid.x2,
    paddingHorizontal: layout.margin,
    gap: grid.x3,
  },
  grabber: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: tone.field },
  header: { minHeight: layout.tapMin, flexDirection: "row", alignItems: "center", gap: grid.x3, paddingTop: grid.x1 },
  closeBtn: {
    width: layout.tapMin,
    height: layout.tapMin,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tone.cardRaised,
  },
  pressed: { opacity: 0.7 },
  /** The lift being replaced: name left, sets right, on one 48 pt row. */
  replacing: {
    minHeight: layout.control,
    flexDirection: "row",
    alignItems: "center",
    gap: grid.x2,
    paddingHorizontal: grid.x4,
    borderRadius: radii.thumb,
    backgroundColor: tone.cardRaised,
  },
  best: { alignSelf: "flex-start", marginBottom: grid.x2 },
  list: { paddingBottom: grid.x4 },
});
