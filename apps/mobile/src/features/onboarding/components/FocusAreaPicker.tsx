import { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { focusAreaCopy } from "@/content/onboarding-flow";
import { AnatomyFigure, type AnatomyMode } from "@/features/anatomy";
import { haptics } from "@/lib/haptics";
import { color, font, radius, space, type } from "@/theme/tokens";

import { MAX_FOCUS_AREAS } from "../flow/variants";
import { anatomySexFor, focusMuscles } from "../quiz-v2-model";
import type { FocusAreaId, SexId } from "../types";

type Props = {
  readonly sex: SexId | null;
  readonly order: readonly FocusAreaId[];
  readonly selected: readonly FocusAreaId[];
  readonly onToggle: (id: FocusAreaId) => void;
};

const FIGURE_H = 128;

/**
 * Stitch S06d focus card: front + back `AnatomyFigure` preview (non-interactive) lighting the
 * picked groups, next to chips in per-sex order. Max 3: a 4th tap is ignored by the store.
 */
export const FocusAreaPicker = ({ sex, order, selected, onToggle }: Props) => {
  const mode = useMemo<AnatomyMode>(() => ({ kind: "focus", muscles: focusMuscles(selected) }), [selected]);
  const full = selected.length >= MAX_FOCUS_AREAS;
  const art = anatomySexFor(sex);

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.caps}>{focusAreaCopy.title}</Text>
        <Text style={styles.max}>{focusAreaCopy.max}</Text>
      </View>
      <View style={styles.card}>
        <View style={styles.figures} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <AnatomyFigure sex={art} side="front" mode={mode} height={FIGURE_H} />
          <AnatomyFigure sex={art} side="back" mode={mode} height={FIGURE_H} />
        </View>
        <View style={styles.chips}>
          {order.map((id) => {
            const on = selected.includes(id);
            const label = focusAreaCopy.labels[id];
            return (
              <Pressable
                key={id}
                accessibilityRole="checkbox"
                accessibilityLabel={label}
                accessibilityState={{ checked: on, disabled: !on && full }}
                onPress={() => {
                  if (!on && full) return;
                  haptics.select();
                  onToggle(id);
                }}
                style={({ pressed }) => [styles.chip, on ? styles.chipOn : styles.chipOff, pressed && styles.pressed]}
              >
                <Text style={[styles.chipText, on ? styles.chipTextOn : null]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: { marginTop: space.xl },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  caps: {
    fontFamily: font.labelBold,
    fontSize: type.labelCaps.size,
    lineHeight: type.labelCaps.line,
    letterSpacing: type.labelCaps.size * type.labelCaps.tracking,
    textTransform: "uppercase",
    color: color.onSurfaceVariant,
  },
  max: { fontFamily: font.bodySemi, fontSize: type.bodySm.size, lineHeight: type.bodySm.line, color: color.onSurfaceVariant },
  card: {
    marginTop: 12,
    padding: space.md,
    gap: 14,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  figures: { width: 136, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.xs },
  chips: { flex: 1, flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  chip: { height: 36, paddingHorizontal: 14, borderRadius: radius.full, alignItems: "center", justifyContent: "center" },
  chipOn: { paddingHorizontal: space.md, backgroundColor: color.primaryContainer },
  chipOff: { backgroundColor: color.surfaceContainerHigh },
  pressed: { transform: [{ scale: 0.97 }] },
  chipText: { fontFamily: font.bodySemi, fontSize: type.bodySm.size, lineHeight: type.bodySm.line, color: color.onSurface },
  chipTextOn: { color: color.onPrimaryFixed },
});
