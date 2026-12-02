import { useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { FIX } from "@/content/meal-snap";
import type { MealSlot } from "@/lib/api";
import { CapsLabel } from "@/ui/CapsLabel";
import { Chip } from "@/ui/Chip";
import { LimeCta } from "@/ui/LimeCta";
import { color, font, radius, space } from "@/theme/tokens";

import { SheetFrame } from "./SheetFrame";
import { capitalize } from "./snap-model";

const SLOTS: readonly MealSlot[] = ["breakfast", "lunch", "dinner", "snack"];

export type FixValues = {
  readonly name: string;
  readonly slot: MealSlot;
  readonly kcal: number;
};

type Props = {
  readonly visible: boolean;
  readonly initial: FixValues;
  /** One line for guess / offline results (r4 §4.4); null hides it. */
  readonly note: string | null;
  readonly onClose: () => void;
  readonly onApply: (values: FixValues) => void;
  /** Ask the model again with the user's note ("with dressing on the side"). */
  readonly onRefine: (note: string) => void;
};

/** Fix: rename, change meal, override kcal, or re-check with a note. */
export const FixSheet = ({
  visible,
  initial,
  note: line,
  onClose,
  onApply,
  onRefine,
}: Props) => {
  const [name, setName] = useState(initial.name);
  const [kcal, setKcal] = useState(String(initial.kcal));
  const [slot, setSlot] = useState<MealSlot>(initial.slot);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!visible) return;
    setName(initial.name);
    setKcal(String(initial.kcal));
    setSlot(initial.slot);
    setNote("");
  }, [visible, initial]);

  const handleApply = () => {
    const n = Math.round(Number(kcal));
    onApply({
      name: name.trim() || initial.name,
      slot,
      kcal: Number.isFinite(n) && n > 0 ? n : initial.kcal,
    });
    onClose();
  };

  const handleRefine = () => {
    if (!note.trim()) return;
    onClose();
    onRefine(note.trim());
  };

  return (
    <SheetFrame visible={visible} title={FIX.title} onClose={onClose}>
      {line ? <Text style={styles.lowNote}>{line}</Text> : null}

      <CapsLabel style={styles.label}>{FIX.name}</CapsLabel>
      <TextInput
        accessibilityLabel={FIX.name}
        value={name}
        onChangeText={setName}
        style={styles.input}
        placeholderTextColor={color.onSurfaceVariant}
      />

      <CapsLabel style={styles.label}>{FIX.kcal}</CapsLabel>
      <TextInput
        accessibilityLabel={FIX.kcal}
        value={kcal}
        onChangeText={(t) => setKcal(t.replace(/[^0-9]/g, ""))}
        keyboardType="number-pad"
        style={styles.input}
      />

      <CapsLabel style={styles.label}>{FIX.meal}</CapsLabel>
      <View style={styles.slots}>
        {SLOTS.map((s) => (
          <Chip key={s} label={capitalize(s)} selected={slot === s} onPress={() => setSlot(s)} />
        ))}
      </View>

      <CapsLabel style={styles.label}>{FIX.note}</CapsLabel>
      <TextInput
        accessibilityLabel={FIX.note}
        value={note}
        onChangeText={setNote}
        placeholder={FIX.notePlaceholder}
        placeholderTextColor={color.onSurfaceVariant}
        style={styles.input}
      />

      <View style={styles.actions}>
        <LimeCta
          label={FIX.recheck}
          variant="dark"
          onPress={handleRefine}
          style={[styles.flex, note.trim() ? null : styles.disabled]}
        />
        <LimeCta label={FIX.apply} onPress={handleApply} style={styles.flex} />
      </View>
    </SheetFrame>
  );
};

const styles = StyleSheet.create({
  lowNote: {
    marginTop: space.sm,
    fontFamily: font.body,
    fontSize: 12,
    lineHeight: 17,
    color: color.onSurfaceVariant,
  },
  label: { marginTop: space.md, marginBottom: 4 },
  input: {
    height: 46,
    borderRadius: radius.DEFAULT,
    backgroundColor: color.surfaceContainerHighest,
    paddingHorizontal: space.md,
    fontFamily: font.body,
    fontSize: 15,
    color: color.onSurface,
  },
  slots: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  actions: { flexDirection: "row", gap: space.sm, marginTop: space.lg },
  flex: { flex: 1 },
  disabled: { opacity: 0.45 },
});
