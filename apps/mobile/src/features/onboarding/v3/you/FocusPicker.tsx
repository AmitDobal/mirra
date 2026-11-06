import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { AnatomyFigure, type AnatomyMode } from "@/features/anatomy";
import { haptics } from "@/lib/haptics";
import { color, font, radius, type } from "@/theme/tokens";

import { MAX_FOCUS_AREAS } from "../../flow/variants";
import { anatomySexFor, focusMuscles } from "../../quiz-v2-model";
import type { FocusAreaId, SexId } from "../../types";
import { areaForMuscles, figureSideFor } from "./you-models";

const FIGURE_H = 250;

type Props = {
  readonly sex: SexId | null;
  readonly order: readonly FocusAreaId[];
  readonly labels: Record<FocusAreaId, string>;
  readonly selected: readonly FocusAreaId[];
  readonly onToggle: (id: FocusAreaId, index: number) => void;
};

/**
 * Stitch s06h: tappable `AnatomyFigure` (250 pt) over wrapping 40 pt chips, max 3. Picking a
 * back-only area (glutes, back) flips the figure so the pick is visible. A 4th pick is ignored.
 */
export const FocusPicker = ({ sex, order, labels, selected, onToggle }: Props) => {
  const [last, setLast] = useState<FocusAreaId | null>(null);
  const mode = useMemo<AnatomyMode>(() => ({ kind: "focus", muscles: focusMuscles(selected) }), [selected]);
  const full = selected.length >= MAX_FOCUS_AREAS;

  const toggle = (id: FocusAreaId) => {
    const on = selected.includes(id);
    if (!on && full) return;
    haptics.select();
    setLast(on ? null : id);
    onToggle(id, order.indexOf(id));
  };

  return (
    <View style={styles.root}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.figure}>
        <AnatomyFigure
          sex={anatomySexFor(sex)}
          side={figureSideFor(last)}
          mode={mode}
          height={FIGURE_H}
          onPressMuscle={(ids) => {
            const area = areaForMuscles(ids);
            if (area) toggle(area);
          }}
        />
      </View>
      <View style={styles.chips}>
        {order.map((id) => {
          const on = selected.includes(id);
          return (
            <Pressable
              key={id}
              accessibilityRole="checkbox"
              accessibilityLabel={labels[id]}
              accessibilityState={{ checked: on, selected: on, disabled: !on && full }}
              onPress={() => toggle(id)}
              style={({ pressed }) => [styles.chip, on ? styles.chipOn : styles.chipOff, pressed ? styles.pressed : null]}
            >
              <Text style={[styles.chipText, on ? styles.chipTextOn : null]}>{labels[id]}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingVertical: 8 },
  figure: { height: FIGURE_H, alignItems: "center", justifyContent: "center" },
  chips: { marginTop: 16, flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 },
  chip: { height: 40, paddingHorizontal: 16, borderRadius: radius.full, alignItems: "center", justifyContent: "center" },
  chipOff: { borderWidth: 1, borderColor: color.surfaceContainerHigh, backgroundColor: color.surfaceContainerLow },
  chipOn: { backgroundColor: color.primaryFixed },
  pressed: { transform: [{ scale: 0.95 }] },
  chipText: {
    fontFamily: font.label,
    fontSize: type.labelMd.size,
    lineHeight: type.labelMd.line,
    letterSpacing: type.labelMd.size * type.labelMd.tracking,
    color: color.onSurface,
  },
  chipTextOn: { color: color.onPrimaryFixed },
});
