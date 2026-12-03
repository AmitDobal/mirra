import { ArrowDown, ArrowUp } from "lucide-react-native";
import { useRef } from "react";
import { StyleSheet, View } from "react-native";

import { EDITOR, MY_WORKOUTS } from "@/content/templates";
import { grid, tone } from "@/theme/r5";
import { Button, Field, Sheet, Txt } from "@/ui/kit";

import { BOUNDS, workBounds, type EditorRow, type RowPatch } from "./editor-model";
import { Stepper } from "./Stepper";

type Props = {
  /** Null = closed. */
  readonly row: EditorRow | null;
  readonly index: number;
  readonly count: number;
  readonly onClose: () => void;
  /** Runs after the sheet is gone (kit `Sheet` rule: navigate only then). */
  readonly onClosed: () => void;
  readonly onPatch: (key: string, patch: RowPatch) => void;
  readonly onMove: (key: string, to: number) => void;
  readonly onSwap: (key: string) => void;
};

/**
 * Sets, range, rest and note for one lift. Timed lifts (plank, carries) count seconds instead
 * of reps. A lift that left the library shows why and offers `Swap lift`; it has no steppers.
 */
export const RowSheet = ({ row, index, count, onClose, onClosed, onPatch, onMove, onSwap }: Props) => {
  // Keep the last row while the sheet slides out.
  const last = useRef<EditorRow | null>(null);
  if (row) last.current = row;
  const r = row ?? last.current;
  if (!r) return null;
  const timed = r.scoring === "time";
  const work = workBounds(r.scoring);
  const patch = (p: RowPatch) => onPatch(r.key, p);

  return (
    <Sheet
      visible={row !== null}
      onClose={onClose}
      onClosed={onClosed}
      title={r.name}
      footer={<Button label={EDITOR.done} onPress={onClose} />}
    >
      {r.missing ? (
        <View style={styles.block}>
          <Txt role="bodySm" ink="body">
            {MY_WORKOUTS.missingNote(1)}
          </Txt>
          <Button variant="secondary" size="md" label={EDITOR.swap} onPress={() => onSwap(r.key)} />
        </View>
      ) : (
        <View style={styles.block}>
          <Stepper label={EDITOR.sets} value={r.sets} {...BOUNDS.sets} onChange={(sets) => patch({ sets })} />
          <Stepper
            label={timed ? EDITOR.secondsFrom : EDITOR.repsFrom}
            value={r.repsMin}
            {...work}
            unit={timed ? "s" : undefined}
            onChange={(repsMin) => patch({ repsMin })}
          />
          <Stepper
            label={timed ? EDITOR.secondsTo : EDITOR.repsTo}
            value={r.repsMax}
            {...work}
            unit={timed ? "s" : undefined}
            onChange={(repsMax) => patch({ repsMax })}
          />
          <Stepper label={EDITOR.rest} value={r.restSec} {...BOUNDS.rest} unit="s" onChange={(restSec) => patch({ restSec })} />
          <Field
            label={EDITOR.note}
            value={r.note}
            onChangeText={(note) => patch({ note })}
            placeholder={EDITOR.notePlaceholder}
            maxLength={BOUNDS.note}
          />
        </View>
      )}
      {count > 1 ? (
        <View style={styles.moves}>
          <Button
            variant="secondary"
            size="md"
            style={styles.move}
            label={EDITOR.moveUp}
            icon={<ArrowUp size={18} color={tone.text} />}
            iconLeading
            disabled={index <= 0}
            onPress={() => onMove(r.key, index - 1)}
          />
          <Button
            variant="secondary"
            size="md"
            style={styles.move}
            label={EDITOR.moveDown}
            icon={<ArrowDown size={18} color={tone.text} />}
            iconLeading
            disabled={index >= count - 1}
            onPress={() => onMove(r.key, index + 1)}
          />
        </View>
      ) : null}
    </Sheet>
  );
};

const styles = StyleSheet.create({
  block: { gap: grid.x3 },
  moves: { flexDirection: "row", gap: grid.x3, marginTop: grid.x2 },
  move: { flex: 1 },
});
