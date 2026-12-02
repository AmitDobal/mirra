import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FIX, RESULT } from "@/content/meal-snap";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { LimeCta } from "@/ui/LimeCta";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

import { AddIngredientSheet } from "./AddIngredientSheet";
import { EnergyRow } from "./EnergyRow";
import { FixSheet, type FixValues } from "./FixSheet";
import { MacroTiles } from "./MacroTiles";
import { PlateRows } from "./PlateRows";
import { PortionSheet } from "./PortionSheet";
import { confidenceLevel, fixLine } from "./result-model";
import { ResultHero } from "./ResultHero";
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

/** s53 result: photo hero, kcal + day ring, macro tiles, one warning chip, plate rows, Fix / Save. */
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
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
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

  return (
    <Animated.View entering={reduced ? undefined : FadeIn.duration(220)} style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 108 + insets.bottom }}
      >
        <ResultHero photoUri={photoUri} name={draft.name} level={level} onClose={onClose} onRetake={onRetake} />
        <EnergyRow kcal={totals.kcal} targetKcal={targetKcal} />
        <MacroTiles totals={totals} />
        <WarningChip warnings={draft.warnings} micros={micros} />
        <PlateRows ingredients={draft.ingredients} onEdit={setPortionFocus} onAdd={() => setAdding(true)} />
      </ScrollView>

      <View style={[sx("absolute bottom-0 left-0 right-0 bg-surface/90 px-5 pt-3"), { paddingBottom: insets.bottom + 8 }]}>
        {saveError ? (
          <Text accessibilityLiveRegion="polite" style={sx("mb-2 font-body-sm text-body-sm text-error")}>
            {saveError}
          </Text>
        ) : null}
        <View style={styles.actions}>
          <LimeCta
            label={RESULT.fix}
            variant="ghost"
            onPress={() => setFixing(true)}
            style={[styles.fix, level.guess && styles.fixGuess]}
          />
          <LimeCta
            label={saving ? RESULT.saving : RESULT.save}
            onPress={onSave}
            accessibilityLabel={RESULT.save}
            style={[styles.save, saving && styles.busy]}
          />
        </View>
      </View>

      <PortionSheet
        visible={portionFocus !== undefined}
        ingredients={draft.ingredients}
        focusId={portionFocus ?? null}
        onClose={() => setPortionFocus(undefined)}
        onApply={(grams) => onDraft(withGrams(draft, grams))}
      />
      <AddIngredientSheet
        visible={adding}
        onClose={() => setAdding(false)}
        onAdd={(i) => onDraft(withIngredient(draft, i))}
      />
      <FixSheet
        visible={fixing}
        initial={fixInitial}
        note={fixLine(draft, { guess: FIX.guessLine, offline: FIX.offlineLine })}
        onClose={() => setFixing(false)}
        onApply={handleFix}
        onRefine={onRefine}
      />
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.surface },
  actions: { flexDirection: "row", gap: 12 },
  fix: { flex: 35, backgroundColor: color.surfaceContainerLow },
  fixGuess: { borderColor: color.primaryFixed },
  save: { flex: 65 },
  busy: { opacity: 0.7 },
});
