import { History, Search, X } from "lucide-react-native";
import { memo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { grid, layout, radii, text, tone } from "@/theme/r5";

import { haptics } from "@/lib/haptics";
import { hitSlopFor } from "@/ui/kit/layout-model";

import { gearIcon } from "./ExerciseRow";

const CHIP_H = 36;
const CHIP_SLOP = hitSlopFor(CHIP_H);

type FieldProps = {
  readonly value: string;
  readonly onChange: (text: string) => void;
  readonly onSubmit?: () => void;
  readonly tone?: "low" | "surface";
};

/** Search field: 48 pt pill, magnifier, clear button with a 44 pt target. */
export const SearchField = ({ value, onChange, onSubmit, tone: fill = "low" }: FieldProps) => (
  <View style={[styles.field, fill === "surface" ? styles.fieldSurface : null]}>
    <Search size={18} color={tone.textMuted} />
    <TextInput
      accessibilityLabel="Search exercises"
      value={value}
      onChangeText={onChange}
      onSubmitEditing={onSubmit}
      placeholder="Search 300+ exercises"
      placeholderTextColor={tone.textMuted}
      autoCorrect={false}
      autoCapitalize="none"
      returnKeyType="search"
      clearButtonMode="never"
      style={styles.input}
    />
    {value ? (
      <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={14} onPress={() => onChange("")}>
        <X size={16} color={tone.textMuted} />
      </Pressable>
    ) : null}
  </View>
);

export type Chip = { readonly id: string; readonly label: string };

type ChipRowProps = {
  readonly chips: readonly Chip[];
  readonly selected: string | null;
  readonly onSelect: (id: string | null) => void;
  /** Leading "All" chip (muscle row). */
  readonly allLabel?: string;
  /** Outline pills with a gear icon (equipment row). */
  readonly variant?: "solid" | "outline";
  readonly a11yPrefix: string;
};

/** Horizontal single-select chip row. Tapping the selected chip clears it. */
export const ChipRow = memo(function ChipRow({ chips, selected, onSelect, allLabel, variant = "solid", a11yPrefix }: ChipRowProps) {
  const solid = variant === "solid";
  const render = (id: string | null, label: string) => {
    const on = selected === id;
    const Icon = !solid && id ? gearIcon([id]) : null;
    return (
      <Pressable
        key={id ?? "all"}
        accessibilityRole="button"
        accessibilityLabel={`${a11yPrefix} ${label}`}
        accessibilityState={{ selected: on }}
        hitSlop={CHIP_SLOP}
        onPress={() => {
          haptics.select();
          onSelect(on && id !== null ? null : id);
        }}
        style={[styles.chip, on ? styles.chipOn : null]}
      >
        {Icon ? <Icon size={14} color={on ? tone.onAccent : tone.textMuted} /> : null}
        <Text style={[text.buttonSm, on ? styles.chipTextOn : styles.chipText]}>{label}</Text>
      </Pressable>
    );
  };
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.bleed}
      contentContainerStyle={styles.chips}
      keyboardShouldPersistTaps="handled"
    >
      {allLabel ? render(null, allLabel) : null}
      {chips.map((c) => render(c.id, c.label))}
    </ScrollView>
  );
});

/** Recent searches (local), shown when the field is empty. */
export const RecentRow = ({ recent, onPick }: { readonly recent: readonly string[]; readonly onPick: (q: string) => void }) =>
  recent.length ? (
    <View style={styles.recentWrap}>
      <Text style={[text.label, styles.label]}>Recent</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.bleed}
        contentContainerStyle={styles.chips}
        keyboardShouldPersistTaps="handled"
      >
        {recent.map((q) => (
          <Pressable key={q} accessibilityRole="button" accessibilityLabel={`Search ${q}`} hitSlop={CHIP_SLOP} onPress={() => onPick(q)} style={styles.chip}>
            <History size={14} color={tone.textMuted} />
            <Text style={[text.buttonSm, styles.chipText]}>{q}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  ) : null;

const styles = StyleSheet.create({
  field: {
    height: layout.control,
    flexDirection: "row",
    alignItems: "center",
    gap: grid.x2,
    paddingHorizontal: grid.x4,
    borderRadius: radii.pill,
    backgroundColor: tone.field,
  },
  fieldSurface: { backgroundColor: tone.cardRaised },
  input: { flex: 1, height: "100%", padding: 0, fontFamily: text.body.fontFamily, fontSize: text.body.fontSize, color: tone.text },
  /** Chip rows scroll edge to edge past the screen margin; the cut chip reads as "more". */
  bleed: { marginHorizontal: -layout.margin, flexGrow: 0 },
  chips: { gap: grid.x2, paddingHorizontal: layout.margin },
  chip: {
    height: CHIP_H,
    flexDirection: "row",
    alignItems: "center",
    gap: grid.x1 + 2,
    paddingHorizontal: grid.x4,
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  chipOn: { backgroundColor: tone.accent },
  chipText: { color: tone.textBody },
  chipTextOn: { color: tone.onAccent },
  recentWrap: { gap: grid.x2 },
  label: { color: tone.textMuted },
});
