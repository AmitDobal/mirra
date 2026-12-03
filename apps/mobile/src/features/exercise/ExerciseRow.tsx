import type { ExerciseListItem } from "@mirra/contracts";
import {
  Activity,
  Cable,
  Check,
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
import Animated from "react-native-reanimated";

import {
  AnatomyFigure,
  type AnatomyMode,
  type AnatomySex,
  type MuscleId,
} from "@/features/anatomy";
import { grid, layout, radii, text, tone } from "@/theme/r5";
import { useCheckPop } from "@/ui/motion/micro";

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
  /** "add" (+) on the hub; "swap" / "add" pill in the sheet; "check" = multi-select (My workouts picker). */
  readonly action: "plus" | "swap" | "add" | "check";
  readonly highlight?: boolean;
  /** `check` only: this lift is picked. */
  readonly checked?: boolean;
  readonly onOpen: (item: ExerciseListItem) => void;
  readonly onAction: (item: ExerciseListItem) => void;
};

/** Multi-select mark (AMI-237): lime with a check when picked; the check pops once. */
const CheckMark = ({ on }: { readonly on: boolean }) => {
  const pop = useCheckPop(on);
  return (
    <View style={[styles.plus, on ? styles.pillLime : null]}>
      {on ? (
        <Animated.View style={pop}>
          <Check size={18} color={tone.onAccent} strokeWidth={3} />
        </Animated.View>
      ) : null}
    </View>
  );
};

/** S25b / S27b result card: anatomy thumb, name, primary-muscle chip, gear, action. Memoized. */
export const ExerciseRow = memo(function ExerciseRow({
  item,
  sex,
  action,
  highlight = false,
  checked = false,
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
            <Icon size={14} color={tone.textMuted} />
            <Text style={styles.gear} numberOfLines={1}>
              {gear}
            </Text>
          </View>
        </View>
      </Pressable>
      {action === "check" ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${checked ? "Unpick" : "Pick"} ${item.name}`}
          accessibilityState={{ selected: checked }}
          hitSlop={8}
          onPress={() => onAction(item)}
        >
          <CheckMark on={checked} />
        </Pressable>
      ) : action === "plus" ? (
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
          <Plus size={18} color={tone.accent} />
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
    gap: grid.x3,
    paddingHorizontal: grid.x3,
    borderRadius: radii.tile,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: tone.hairline,
    backgroundColor: tone.card,
  },
  main: { minWidth: 0, flex: 1, flexDirection: "row", alignItems: "center", gap: grid.x3, alignSelf: "stretch" },
  rowBest: { borderWidth: 2, borderColor: tone.accent },
  pressed: { opacity: 0.8 },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: radii.thumb,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: tone.cardRaised,
  },
  body: { minWidth: 0, flex: 1, gap: grid.x1 },
  name: { ...text.subhead, color: tone.text },
  meta: { flexDirection: "row", alignItems: "center", gap: grid.x1 + 2 },
  chip: { borderRadius: radii.pill, paddingHorizontal: grid.x2, paddingVertical: 2, backgroundColor: tone.cardRaised },
  chipText: { ...text.bodySm, color: tone.accent2 },
  gear: { ...text.bodySm, flexShrink: 1, color: tone.textMuted },
  plus: {
    width: layout.tapMin,
    height: layout.tapMin,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tone.cardRaised,
  },
  pill: {
    height: layout.tapMin,
    minWidth: 72,
    paddingHorizontal: grid.x4,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tone.cardRaised,
  },
  pillLime: { backgroundColor: tone.accent },
  pillText: { ...text.buttonSm, color: tone.text },
  pillTextLime: { color: tone.onAccent },
  skelFill: { backgroundColor: tone.cardRaised },
  bar: { height: 12, borderRadius: 6, backgroundColor: tone.cardRaised },
  barShort: { width: "40%" },
});
