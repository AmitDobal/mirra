import { Moon } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { rebuildCopy as t } from "@/content/rebuild";
import { exercisePhoto } from "@/features/today/exercise-photo";
import { color, font, radius } from "@/theme/tokens";
import { useSelectSpring } from "@/ui/motion";
import { IconTile } from "@/ui/visual/IconTile";
import { PhotoThumb } from "@/ui/visual/PhotoThumb";

import type { ScheduleRow } from "./rebuild-view";

type Seg = "new" | "before";

type Props = {
  readonly next: readonly ScheduleRow[];
  readonly before: readonly ScheduleRow[];
};

const Segment = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => {
  const spring = useSelectSpring(active);
  return (
    <Animated.View style={[styles.segWrap, spring]}>
      <Pressable
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        onPress={onPress}
        style={[styles.seg, active && styles.segOn]}
      >
        <Text style={[styles.segText, active && styles.segTextOn]}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
};

/** s66 photo row: round workout photo (moon tile on rest), `Thu • Push Day`, minutes, `Moved`. */
const Row = ({ row, index }: { readonly row: ScheduleRow; readonly index: number }) => {
  const title = `${row.day} • ${row.rest ? t.rest : row.title}`;
  const sub = row.minutes != null ? t.minutes(row.minutes) : null;
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={[title, sub, row.moved ? t.movedChip : null].filter(Boolean).join(", ")}
    >
      {row.rest ? (
        <IconTile icon={Moon} tone="neutral" size={48} />
      ) : (
        <PhotoThumb source={exercisePhoto(row.title, index)} size={48} />
      )}
      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {sub ? <Text style={styles.sub}>{sub}</Text> : null}
      </View>
      {row.moved ? (
        <View style={styles.moved}>
          <Text style={styles.movedText}>{t.movedChip}</Text>
        </View>
      ) : null}
    </View>
  );
};

/** s66 `New` / `Before` segment over the schedule photo rows. */
export const RebuildSchedule = ({ next, before }: Props) => {
  const [seg, setSeg] = useState<Seg>("new");
  const rows = seg === "new" ? next : before;
  return (
    <View style={styles.wrap}>
      <View style={styles.segBar} accessibilityRole="tablist">
        <Segment label={t.segNew} active={seg === "new"} onPress={() => setSeg("new")} />
        <Segment label={t.segBefore} active={seg === "before"} onPress={() => setSeg("before")} />
      </View>
      {rows.length === 0 ? (
        <Text style={styles.empty}>{t.empty}</Text>
      ) : (
        rows.map((r, i) => <Row key={`${seg}:${r.date}`} row={r} index={i} />)
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  segBar: {
    flexDirection: "row",
    padding: 6,
    marginBottom: 8,
    borderRadius: radius.full,
    backgroundColor: color.surfaceContainerLow,
  },
  segWrap: { flex: 1 },
  seg: { height: 36, alignItems: "center", justifyContent: "center", borderRadius: radius.full },
  segOn: { backgroundColor: color.primaryFixed },
  segText: { fontFamily: font.headlineSemi, fontSize: 14, lineHeight: 18, color: color.outline },
  segTextOn: { color: color.onPrimaryFixed },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: color.surfaceContainerLow,
  },
  text: { flex: 1, minWidth: 0 },
  title: { fontFamily: font.headline, fontSize: 14, lineHeight: 18, color: color.onSurface },
  sub: { marginTop: 2, fontFamily: font.body, fontSize: 12, lineHeight: 16, color: color.outline },
  moved: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.full, backgroundColor: color.secondaryContainer },
  movedText: { fontFamily: font.headlineSemi, fontSize: 11, lineHeight: 14, color: color.secondary },
  empty: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.onSurfaceVariant },
});
