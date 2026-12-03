import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { FIX } from "@/content/meal-snap";
import type { MealSlot } from "@/lib/api";
import { grid } from "@/theme/r5";
import { Button, Chip, Field, Sheet, Txt } from "@/ui/kit";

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
  /** One line for estimate / offline results; null hides it. */
  readonly note: string | null;
  readonly onClose: () => void;
  readonly onApply: (values: FixValues) => void;
  /** Ask the model again with the user's note ("with dressing on the side"). */
  readonly onRefine: (note: string) => void;
};

/**
 * Fix: rename, change the meal, override kcal (all local, no AI), or re-check with a note.
 * `Re-check` is a second AI estimate: it runs only from that tap and only with a note typed.
 */
export const FixSheet = ({ visible, initial, note: line, onClose, onApply, onRefine }: Props) => {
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
    onApply({ name: name.trim() || initial.name, slot, kcal: Number.isFinite(n) && n > 0 ? n : initial.kcal });
    onClose();
  };

  const handleRefine = () => {
    if (!note.trim()) return;
    onClose();
    onRefine(note.trim());
  };

  return (
    <Sheet
      visible={visible}
      title={FIX.title}
      onClose={onClose}
      footer={
        <>
          <Button label={FIX.apply} onPress={handleApply} />
          <Button label={FIX.recheck} variant="ghost" disabled={!note.trim()} onPress={handleRefine} />
        </>
      }
    >
      {line ? (
        <Txt role="bodySm" ink="muted">
          {line}
        </Txt>
      ) : null}
      <Field label={FIX.name} value={name} onChangeText={setName} maxLength={80} />
      <Field
        label={FIX.kcal}
        unit="kcal"
        value={kcal}
        onChangeText={(t) => setKcal(t.replace(/[^0-9]/g, ""))}
        keyboardType="number-pad"
        maxLength={5}
      />
      <View style={styles.group}>
        <Txt role="label">{FIX.meal}</Txt>
        <View style={styles.wrap}>
          {SLOTS.map((s) => (
            <Chip key={s} label={capitalize(s)} selected={slot === s} onPress={() => setSlot(s)} />
          ))}
        </View>
      </View>
      <Field label={FIX.note} value={note} onChangeText={setNote} placeholder={FIX.notePlaceholder} maxLength={200} />
    </Sheet>
  );
};

const styles = StyleSheet.create({
  group: { gap: grid.x2 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: grid.x2 },
});
