import { RotateCw } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { FIX, RESULT } from "@/content/meal-snap";
import { layout, radii, tone } from "@/theme/r5";
import { Button, Enter, Screen, ScreenHeader, Txt } from "@/ui/kit";

import { AddIngredientSheet } from "./AddIngredientSheet";
import { FixSheet, type FixValues } from "./FixSheet";
import { PlateRows } from "./PlateRows";
import { PortionSheet } from "./PortionSheet";
import { confidenceLevel, fixLine } from "./result-model";
import { ResultSummary } from "./ResultSummary";
import { microsOf, totalsOf, withGrams, withIngredient, withKcal, type SnapDraft } from "./snap-model";
import { WarningChip } from "./WarningChip";

type Props = {
  readonly draft: SnapDraft;
  readonly onDraft: (next: SnapDraft) => void;
  readonly photoUri: string | null;
  readonly targetKcal: number;
  readonly saving: boolean;
  readonly saveError: string | null;
  readonly onSave: () => void;
  readonly onClose: () => void;
  readonly onRetake: () => void;
  readonly onRefine: (note: string) => void;
};

/**
 * Meal result (spec r5-revamp §8): "Is this right?". Summary, one warning button, the items
 * on the plate, and `Save meal` in the sticky zone with `Fix details` under it. Editing a
 * portion or the kcal is local math: the big number counts from the old value, no AI call.
 */
export const ResultView = ({
  draft,
  onDraft,
  photoUri,
  targetKcal,
  saving,
  saveError,
  onSave,
  onClose,
  onRetake,
  onRefine,
}: Props) => {
  const [portionFocus, setPortionFocus] = useState<string | undefined>(undefined);
  const [adding, setAdding] = useState(false);
  const [fixing, setFixing] = useState(false);

  const totals = useMemo(() => totalsOf(draft), [draft]);
  const micros = useMemo(() => microsOf(draft), [draft]);
  const level = confidenceLevel(draft);
  const fixInitial: FixValues = useMemo(
    () => ({ name: draft.name, slot: draft.slot, kcal: totals.kcal }),
    [draft.name, draft.slot, totals.kcal],
  );

  const handleFix = (v: FixValues) => {
    const renamed = { ...draft, name: v.name, slot: v.slot };
    onDraft(v.kcal !== totals.kcal ? withKcal(renamed, v.kcal) : renamed);
  };

  const retakeLabel = photoUri ? RESULT.retake : RESULT.rewrite;

  return (
    <Screen
      header={
        <ScreenHeader
          variant="modal"
          onBack={onClose}
          backLabel={RESULT.close}
          trailing={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={retakeLabel}
              onPress={onRetake}
              style={({ pressed }) => [styles.round, pressed ? styles.pressed : null]}
            >
              <RotateCw size={20} color={tone.text} />
            </Pressable>
          }
        />
      }
      footer={
        <>
          {saveError ? (
            <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite">
              <Txt role="bodySm" ink="danger" center>
                {saveError}
              </Txt>
            </View>
          ) : null}
          <Button label={RESULT.save} accessibilityLabel={RESULT.save} loading={saving} onPress={onSave} />
          <Button label={RESULT.fix} variant="ghost" onPress={() => setFixing(true)} />
        </>
      }
    >
      <View style={styles.sections}>
        <Enter index={0}>
          <ResultSummary photoUri={photoUri} name={draft.name} level={level} totals={totals} targetKcal={targetKcal} />
        </Enter>
        <Enter index={1}>
          <WarningChip warnings={draft.warnings} micros={micros} />
        </Enter>
        <Enter index={2}>
          <PlateRows ingredients={draft.ingredients} onEdit={setPortionFocus} onAdd={() => setAdding(true)} />
        </Enter>
      </View>

      <PortionSheet
        visible={portionFocus !== undefined}
        ingredients={draft.ingredients}
        focusId={portionFocus ?? null}
        onClose={() => setPortionFocus(undefined)}
        onApply={(grams) => onDraft(withGrams(draft, grams))}
      />
      <AddIngredientSheet visible={adding} onClose={() => setAdding(false)} onAdd={(i) => onDraft(withIngredient(draft, i))} />
      <FixSheet
        visible={fixing}
        initial={fixInitial}
        note={fixLine(draft, { guess: FIX.guessLine, offline: FIX.offlineLine })}
        onClose={() => setFixing(false)}
        onApply={handleFix}
        onRefine={onRefine}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  sections: { gap: layout.section },
  round: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  pressed: { opacity: 0.7 },
});
