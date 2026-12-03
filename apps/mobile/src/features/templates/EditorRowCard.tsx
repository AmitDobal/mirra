import { GripVertical, X } from "lucide-react-native";
import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { EDITOR, MY_WORKOUTS } from "@/content/templates";
import { PersonThumb } from "@/features/person/PersonCutout";
import { haptics } from "@/lib/haptics";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Txt } from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";

import type { EditorRow } from "./editor-model";
import { rowLine } from "./template-view";

/** Fixed geometry: the drag maps finger distance to an index by this stride. */
export const EDITOR_ROW_HEIGHT = 72;
export const EDITOR_ROW_STRIDE = EDITOR_ROW_HEIGHT + layout.gutter;

type Props = {
  readonly row: EditorRow;
  readonly index: number;
  readonly onEdit: (key: string) => void;
  readonly onRemove: (key: string) => void;
  /** Finger released `dy` pt from where the drag began. */
  readonly onDrop: (key: string, dy: number) => void;
  /** True from touch-down on the handle to release: the screen stops scrolling meanwhile. */
  readonly onDragging: (active: boolean) => void;
};

/**
 * One lift in the editor: thumb, name, dose line, drag handle, remove. The row follows the
 * finger while dragged (a transform on this row only); the list reorders on release. Move up /
 * Move down in the row sheet do the same for VoiceOver and Switch Control.
 */
export const EditorRowCard = memo(function EditorRowCard({ row, index, onEdit, onRemove, onDrop, onDragging }: Props) {
  const y = useSharedValue(0);
  const lifted = useSharedValue(0);

  const pan = usePanGesture({
    activeOffsetY: [-4, 4],
    failOffsetX: [-24, 24],
    onBegin: () => {
      "worklet";
      runOnJS(onDragging)(true);
    },
    onActivate: () => {
      "worklet";
      lifted.value = 1;
      runOnJS(haptics.select)();
    },
    onUpdate: (e) => {
      "worklet";
      y.value += e.changeY;
    },
    onFinalize: () => {
      "worklet";
      const dy = y.value;
      y.value = withTiming(0, { duration: DUR.quick });
      lifted.value = 0;
      runOnJS(onDragging)(false);
      if (dy !== 0) runOnJS(onDrop)(row.key, dy);
    },
  });

  const drag = useAnimatedStyle(() => ({
    zIndex: lifted.value ? 2 : 0,
    transform: [{ translateY: y.value }, { scale: lifted.value ? 1.02 : 1 }],
  }));

  return (
    <Animated.View style={[styles.row, drag]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={EDITOR.editRow(row.name)}
        accessibilityHint={row.missing ? MY_WORKOUTS.notAvailable : rowLine(row)}
        onPress={() => onEdit(row.key)}
        style={({ pressed }) => [styles.main, pressed ? styles.pressed : null]}
      >
        <View style={row.missing ? styles.dim : null}>
          <PersonThumb lift={row.name} index={index} size={48} />
        </View>
        <View style={styles.copy}>
          <Txt role="subhead" numberOfLines={1} ink={row.missing ? "muted" : "strong"}>
            {row.name}
          </Txt>
          <Txt role="bodySm" ink={row.missing ? "danger" : "muted"} numberOfLines={1}>
            {row.missing ? MY_WORKOUTS.notAvailable : rowLine(row)}
          </Txt>
        </View>
      </Pressable>
      <GestureDetector gesture={pan}>
        <View accessible accessibilityLabel={EDITOR.drag(row.name)} style={styles.handle}>
          <GripVertical size={20} color={tone.textMuted} />
        </View>
      </GestureDetector>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={EDITOR.remove(row.name)}
        onPress={() => onRemove(row.key)}
        style={({ pressed }) => [styles.remove, pressed ? styles.pressed : null]}
      >
        <X size={18} color={tone.text} />
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  row: {
    height: EDITOR_ROW_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radii.tile,
    paddingLeft: grid.x3,
    paddingRight: grid.x2,
    backgroundColor: tone.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: tone.hairline,
  },
  main: { minWidth: 0, flex: 1, alignSelf: "stretch", flexDirection: "row", alignItems: "center", gap: grid.x3 },
  copy: { minWidth: 0, flex: 1, gap: 2 },
  dim: { opacity: 0.4 },
  handle: { width: layout.tapMin, height: layout.tapMin, alignItems: "center", justifyContent: "center" },
  remove: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  pressed: { opacity: 0.7 },
});
