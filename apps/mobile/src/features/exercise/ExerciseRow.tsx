import type { ExerciseListItem } from "@mirra/contracts";
import {
  Activity,
  Cable,
  Circle,
  Cog,
  Dumbbell,
  PersonStanding,
  Plus,
  Weight,
  type LucideIcon,
} from "lucide-react-native";
import { memo, useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import {
  AnatomyFigure,
  type AnatomyMode,
  type AnatomySex,
  type MuscleId,
} from "@/features/anatomy";
import { color, font, radius } from "@/theme/tokens";

import { equipmentLabel, primaryLabel } from "./library-item";

/** Fixed row geometry so FlatList can use getItemLayout. */
export const ROW_HEIGHT = 88;
export const ROW_GAP = 12;
export const ROW_STRIDE = ROW_HEIGHT + ROW_GAP;

const BACK_VIEW: ReadonlySet<MuscleId> = new Set([
  "lats",
  "upper_back",
  "lower_back",
  "rear_delts",
  "triceps",
  "hamstrings",
  "glutes",
  "traps",
]);

const GEAR_ICON: Readonly<Record<string, LucideIcon>> = {
  barbell: Dumbbell,
  dumbbells: Dumbbell,
  cables: Cable,
  machines: Cog,
  bodyweight: PersonStanding,
  kettlebell: Weight,
  bands: Activity,
  medicine_ball: Circle,
};

export const gearIcon = (ids: readonly string[]): LucideIcon =>
  GEAR_ICON[ids.find((id) => id !== "bench") ?? "bodyweight"] ?? PersonStanding;

/** S25b anatomy thumbnail: one figure side, the primary mover lit lime. */
export const AnatomyThumb = memo(function AnatomyThumb({
  item,
  sex,
}: {
  readonly item: Pick<ExerciseListItem, "muscles" | "primaryMuscle">;
  readonly sex: AnatomySex | null;
}) {
  const mode = useMemo<AnatomyMode>(
    () => ({ kind: "focus", muscles: item.muscles }),
    [item.muscles],
  );
  return (
    <View
      style={styles.thumb}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <AnatomyFigure
        sex={sex}
        side={BACK_VIEW.has(item.primaryMuscle) ? "back" : "front"}
        mode={mode}
        height={56}
      />
    </View>
  );
});

type Props = {
  readonly item: ExerciseListItem;
  readonly sex: AnatomySex | null;
  /** "add" (+) on the hub; "swap" / "add" pill in the sheet. */
  readonly action: "plus" | "swap" | "add";
  readonly highlight?: boolean;
  readonly onOpen: (item: ExerciseListItem) => void;
  readonly onAction: (item: ExerciseListItem) => void;
};

/** S25b / S27b result card: anatomy thumb, name, primary-muscle chip, gear, action. Memoized. */
export const ExerciseRow = memo(function ExerciseRow({
  item,
  sex,
  action,
  highlight = false,
  onOpen,
  onAction,
}: Props) {
  const Icon = gearIcon(item.equipment);
  const gear = equipmentLabel(item.equipment);
  const muscle = primaryLabel(item);
  const verb = action === "swap" ? "Swap to" : "Add";
  return (
    <View style={[styles.row, highlight ? styles.rowBest : null]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${item.name}`}
        accessibilityHint={`${muscle}, ${gear}`}
        onPress={() => onOpen(item)}
        style={({ pressed }) => [styles.main, pressed ? styles.pressed : null]}
      >
        <AnatomyThumb item={item} sex={sex} />
        <View style={styles.body}>
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
          <View style={styles.meta}>
            <View style={styles.chip}>
              <Text style={styles.chipText}>{muscle}</Text>
            </View>
            <Icon size={13} color={color.onSurfaceVariant} />
            <Text style={styles.gear} numberOfLines={1}>
              {gear}
            </Text>
          </View>
        </View>
      </Pressable>
      {action === "plus" ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Add ${item.name} to today`}
          hitSlop={8}
          onPress={() => onAction(item)}
          style={({ pressed }) => [
            styles.plus,
            pressed ? styles.pressed : null,
          ]}
        >
          <Plus size={18} color={color.primaryFixed} />
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${verb} ${item.name}`}
          hitSlop={6}
          onPress={() => onAction(item)}
          style={({ pressed }) => [
            styles.pill,
            highlight ? styles.pillLime : null,
            pressed ? styles.pressed : null,
          ]}
        >
          <Text
            style={[styles.pillText, highlight ? styles.pillTextLime : null]}
          >
            {action === "swap" ? "Swap" : "Add"}
          </Text>
        </Pressable>
      )}
    </View>
  );
});

/** Loading placeholder with the row's exact geometry. */
export const RowSkeleton = () => (
  <View
    style={styles.row}
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
  >
    <View style={[styles.thumb, styles.skelFill]} />
    <View style={styles.body}>
      <View style={[styles.bar, { width: "70%" }]} />
      <View style={[styles.bar, styles.barShort]} />
    </View>
    <View style={[styles.plus, styles.skelFill]} />
  </View>
);

const styles = StyleSheet.create({
  row: {
    height: ROW_HEIGHT,
    marginBottom: ROW_GAP,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  main: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    alignSelf: "stretch",
  },
  rowBest: {
    borderWidth: 2,
    borderColor: color.primaryFixed,
    backgroundColor: color.surfaceContainer,
  },
  pressed: { opacity: 0.8 },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: color.surfaceContainer,
  },
  body: { flex: 1, gap: 6 },
  name: {
    fontFamily: font.headlineSemi,
    fontSize: 16,
    lineHeight: 22,
    color: color.onSurface,
  },
  meta: { flexDirection: "row", alignItems: "center", gap: 6 },
  chip: {
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 2,
    backgroundColor: color.secondaryContainer,
  },
  chipText: {
    fontFamily: font.label,
    fontSize: 12,
    lineHeight: 16,
    color: color.secondary,
  },
  gear: {
    flexShrink: 1,
    fontFamily: font.body,
    fontSize: 12,
    lineHeight: 16,
    color: color.onSurfaceVariant,
  },
  plus: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHigh,
  },
  pill: {
    height: 40,
    minWidth: 72,
    paddingHorizontal: 16,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHigh,
  },
  pillLime: { backgroundColor: color.primaryFixed },
  pillText: { fontFamily: font.label, fontSize: 14, color: color.onSurface },
  pillTextLime: { color: color.onPrimaryFixed },
  skelFill: { backgroundColor: color.surfaceContainerHigh },
  bar: {
    height: 12,
    borderRadius: 6,
    backgroundColor: color.surfaceContainerHigh,
  },
  barShort: { width: "40%" },
});
