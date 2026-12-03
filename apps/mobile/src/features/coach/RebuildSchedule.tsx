import { Moon } from "lucide-react-native";
import { memo, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { rebuildCopy as t } from "@/content/rebuild";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Chip, ListRow, Tag, Txt } from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

import type { ScheduleRow } from "./rebuild-view";

type Seg = "new" | "before";

type Props = {
  readonly next: readonly ScheduleRow[];
  readonly before: readonly ScheduleRow[];
};

/** One day: the weekday in the leading tile, the session, minutes, and `Moved` when it moved. */
const Row = memo(({ row }: { readonly row: ScheduleRow }) => (
  <ListRow
    title={row.rest ? t.rest : row.title}
    sub={row.minutes != null ? t.minutes(row.minutes) : undefined}
    leading={
      <View style={styles.day}>
        {row.rest ? <Moon size={18} color={tone.accent2} /> : null}
        <Txt role="buttonSm" ink={row.rest ? "muted" : "strong"}>
          {row.day}
        </Txt>
      </View>
    }
    trailing={row.moved ? <Tag tone="lime" label={t.movedChip} /> : <View />}
  />
));
Row.displayName = "RebuildRow";

/**
 * The week as rows (r5, audit C-04: the dot grid needed a legend, the rows do not).
 * `New` / `Before` are two chips; switching cross-fades the rows once (160 ms).
 */
export const RebuildSchedule = memo(({ next, before }: Props) => {
  const [seg, setSeg] = useState<Seg>("new");
  const reduced = useReducedMotion();
  const fade = useSharedValue(1);
  useEffect(() => {
    if (reduced) return;
    fade.value = 0.3;
    fade.value = withTiming(1, { duration: DUR.quick, easing: Easing.out(Easing.cubic) });
  }, [seg, reduced, fade]);
  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.value }));
  const rows = seg === "new" ? next : before;
  return (
    <View style={styles.root}>
      {next.length > 0 ? (
        <View style={styles.segs} accessibilityRole="tablist">
          <Chip label={t.segNew} selected={seg === "new"} onPress={() => setSeg("new")} />
          <Chip label={t.segBefore} selected={seg === "before"} onPress={() => setSeg("before")} />
        </View>
      ) : null}
      <Animated.View style={[styles.rows, fadeStyle]}>
        {rows.length === 0 ? (
          <Txt role="body" ink="muted">
            {t.empty}
          </Txt>
        ) : (
          rows.map((row) => <Row key={row.date} row={row} />)
        )}
      </Animated.View>
    </View>
  );
});
RebuildSchedule.displayName = "RebuildSchedule";

const styles = StyleSheet.create({
  root: { gap: layout.gutter },
  segs: { flexDirection: "row", gap: grid.x2 },
  rows: { gap: grid.x2 },
  day: {
    width: layout.control,
    height: layout.control,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.thumb,
    backgroundColor: tone.cardRaised,
  },
});
