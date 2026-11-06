import { History, Search, X } from "lucide-react-native";
import { memo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { color, font, radius, space } from "@/theme/tokens";

import { gearIcon } from "./ExerciseRow";

type FieldProps = {
  readonly value: string;
  readonly onChange: (text: string) => void;
  readonly onSubmit?: () => void;
  readonly tone?: "low" | "surface";
};

/** S25b / S27b search field: 52pt pill, magnifier, clear button. */
export const SearchField = ({ value, onChange, onSubmit, tone = "low" }: FieldProps) => (
  <View style={[styles.field, tone === "surface" ? styles.fieldSurface : null]}>
    <Search size={18} color={color.onSurfaceVariant} />
    <TextInput
      accessibilityLabel="Search exercises"
      value={value}
      onChangeText={onChange}
      onSubmitEditing={onSubmit}
      placeholder="Search 300+ exercises"
      placeholderTextColor={color.onSurfaceVariant}
      autoCorrect={false}
      autoCapitalize="none"
      returnKeyType="search"
      clearButtonMode="never"
      style={styles.input}
    />
    {value ? (
      <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10} onPress={() => onChange("")}>
        <X size={16} color={color.onSurfaceVariant} />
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
        hitSlop={4}
        onPress={() => onSelect(on && id !== null ? null : id)}
        style={[solid ? styles.solid : styles.outline, on ? (solid ? styles.solidOn : styles.outlineOn) : null]}
      >
        {Icon ? <Icon size={13} color={on ? color.onSurface : color.onSurfaceVariant} /> : null}
        <Text style={[solid ? styles.solidText : styles.outlineText, on ? (solid ? styles.solidTextOn : styles.outlineTextOn) : null]}>
          {label}
        </Text>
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
      <Text style={styles.label}>Recent</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.bleed}
        contentContainerStyle={styles.chips}
        keyboardShouldPersistTaps="handled"
      >
        {recent.map((q) => (
          <Pressable key={q} accessibilityRole="button" accessibilityLabel={`Search ${q}`} onPress={() => onPick(q)} style={styles.recent}>
            <History size={13} color={color.onSurfaceVariant} />
            <Text style={styles.recentText}>{q}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  ) : null;

const styles = StyleSheet.create({
  field: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 18,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  fieldSurface: { backgroundColor: color.surface },
  input: { flex: 1, height: "100%", fontFamily: font.bodyMedium, fontSize: 16, color: color.onSurface },
  /** Chip rows scroll edge to edge past the 20pt screen margin (Stitch S25b). */
  bleed: { marginHorizontal: -space.margin, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: space.margin },
  solid: {
    height: 36,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: radius.full,
    backgroundColor: color.surfaceContainerHigh,
  },
  solidOn: { backgroundColor: color.primaryFixed },
  solidText: { fontFamily: font.label, fontSize: 14, color: color.onSurface },
  solidTextOn: { color: color.onPrimaryFixed },
  outline: {
    height: 32,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: color.outlineVariant,
    backgroundColor: color.surfaceContainerLow,
  },
  outlineOn: { borderColor: color.onSurfaceVariant, backgroundColor: color.surfaceContainerHighest },
  outlineText: { fontFamily: font.label, fontSize: 13, color: color.onSurfaceVariant },
  outlineTextOn: { color: color.onSurface },
  recentWrap: { gap: 8 },
  label: {
    fontFamily: font.labelBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.88,
    textTransform: "uppercase",
    color: color.onSurfaceVariant,
  },
  recent: {
    height: 32,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    backgroundColor: color.surfaceContainerHigh,
  },
  recentText: { fontFamily: font.bodyMedium, fontSize: 13, color: color.onSurface },
});
