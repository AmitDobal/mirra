import type { ExerciseListItem, LibraryEquipmentId, MuscleId } from "@mirra/contracts";
import { X, Zap } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, View, type ListRenderItem } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MUSCLE_LABEL } from "@/features/anatomy/muscle-ids";
import { useProfileSex } from "@/features/exercise/body-map/use-profile-sex";
import type { PlanExercise } from "@/lib/api";
import { getLibraryExercise } from "@/lib/api/exercise-library";
import { color, space } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";

import { GENERIC_STEPS, entryForPlanExercise, type CatalogEntry } from "./catalog";
import { ExerciseRow, RowSkeleton } from "./ExerciseRow";
import { HubEmpty } from "./HubSections";
import { ChipRow, SearchField } from "./HubSearch";
import { MUSCLE_CHIPS, entryFromLibrary, recallItem } from "./library-item";
import { styles } from "./SwapAddSheet.styles";
import { useExerciseSearch } from "./use-exercise-search";

export type SheetMode =
  | { readonly kind: "add" }
  | { readonly kind: "swap"; readonly exercise: PlanExercise };

type Props = {
  readonly mode: SheetMode | null;
  readonly session: readonly PlanExercise[];
  /** Library gear the user owns ("My equipment" chip). */
  readonly owned: readonly LibraryEquipmentId[];
  readonly onClose: () => void;
  readonly onSelect: (entry: CatalogEntry) => void;
};

/** S27b swap / add sheet: the hub's server search, chips and result cards. */
export const SwapAddSheet = ({ mode, session, owned, onClose, onSelect }: Props) => (
  <Modal visible={mode !== null} transparent animationType="slide" onRequestClose={onClose}>
    {mode ? (
      <SheetBody
        key={mode.kind === "swap" ? mode.exercise.id : "add"}
        mode={mode}
        session={session}
        owned={owned}
        onClose={onClose}
        onSelect={onSelect}
      />
    ) : null}
  </Modal>
);

const SWAP_CHIPS = [
  { id: "same", label: "Same muscle" },
  { id: "mine", label: "My equipment" },
  { id: "all", label: "All" },
];

const norm = (s: string) => s.trim().toLowerCase();

/** Primary muscle of the lift being replaced: remembered list row, else the library entry. */
const useTargetMuscle = (canonicalId: string | null | undefined): MuscleId | null => {
  const [muscle, setMuscle] = useState<MuscleId | null>(() => (canonicalId ? recallItem(canonicalId)?.primaryMuscle ?? null : null));
  useEffect(() => {
    if (!canonicalId || muscle) return;
    let alive = true;
    getLibraryExercise(canonicalId)
      .then((e) => {
        const top = e.muscles.find((m) => m.role === "primary") ?? e.muscles[0];
        if (alive && top) setMuscle(top.id);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [canonicalId, muscle]);
  return muscle;
};

const SheetBody = ({ mode, session, owned, onClose, onSelect }: Props & { mode: SheetMode }) => {
  const insets = useSafeAreaInsets();
  const sex = useProfileSex() === "female" ? "female" : "male";
  const isSwap = mode.kind === "swap";
  const target = isSwap ? mode.exercise : null;
  const targetMuscle = useTargetMuscle(target?.canonicalId);
  const [query, setQuery] = useState("");
  const [chip, setChip] = useState<string | null>(isSwap ? "same" : null);

  const swapMuscle = isSwap && chip !== "all" && targetMuscle ? [targetMuscle] : [];
  const search = useExerciseSearch({
    query,
    muscle: isSwap ? swapMuscle : chip ? [chip] : [],
    equipment: isSwap && chip === "mine" ? [...owned] : [],
  });

  const taken = useMemo(
    () => new Set(session.flatMap((e) => [norm(e.name), e.canonicalId ?? ""]).filter(Boolean)),
    [session],
  );
  const rows = useMemo(
    () => search.items.filter((i) => !taken.has(i.canonicalId) && !taken.has(norm(i.name))),
    [search.items, taken],
  );
  const showBest = isSwap && chip === "same" && !search.settledQuery.trim() && rows.length > 0;
  const best = showBest ? rows[0] : null;
  const rest = best ? rows.slice(1) : rows;

  const pick = useCallback((item: ExerciseListItem) => onSelect(entryFromLibrary(item, GENERIC_STEPS)), [onSelect]);
  const renderItem = useCallback<ListRenderItem<ExerciseListItem>>(
    ({ item }) => <ExerciseRow item={item} sex={sex} action={isSwap ? "swap" : "add"} onOpen={pick} onAction={pick} />,
    [sex, isSwap, pick],
  );

  const muscleName = targetMuscle ? MUSCLE_LABEL[targetMuscle] : target ? entryForPlanExercise(target).muscle : "";

  return (
    <View style={styles.backdrop}>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" onPress={onClose} style={StyleSheet.absoluteFill} />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, space.md) }]}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <View style={styles.flex1}>
            <View style={styles.eyebrow}>
              <View style={styles.dot} />
              <CapsLabel tone="lime">{isSwap ? "Movement replacement" : "Add to today"}</CapsLabel>
            </View>
            <Text style={styles.title}>{isSwap ? "Swap exercise" : "Add exercise"}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={styles.closeBtn}>
            <X size={18} color={color.onSurface} />
          </Pressable>
        </View>

        {target ? (
          <View style={styles.replacing}>
            <Text style={styles.replLabel}>Replacing</Text>
            <Text style={styles.replName} numberOfLines={1}>
              {target.name}
            </Text>
            <View style={styles.replSets}>
              <Text style={styles.replSetsText}>
                {target.targetSets} × {target.targetReps}
              </Text>
            </View>
            <Text style={styles.replMuscle} numberOfLines={1}>
              {muscleName}
            </Text>
          </View>
        ) : null}

        <SearchField value={query} onChange={setQuery} tone="surface" />
        {isSwap ? (
          <ChipRow chips={SWAP_CHIPS} selected={chip} onSelect={(id) => setChip(id ?? "all")} a11yPrefix="Show" />
        ) : (
          <ChipRow chips={MUSCLE_CHIPS} selected={chip} onSelect={setChip} allLabel="All" a11yPrefix="Filter" />
        )}

        <FlatList
          style={styles.flex1}
          data={rest}
          keyExtractor={(i) => i.canonicalId}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          onEndReached={search.loadMore}
          onEndReachedThreshold={0.6}
          initialNumToRender={6}
          windowSize={5}
          ListHeaderComponent={
            best ? (
              <View>
                <View style={styles.bestBadge}>
                  <Zap size={11} color={color.onPrimaryFixed} />
                  <Text style={styles.bestText}>BEST MATCH</Text>
                </View>
                <ExerciseRow item={best} sex={sex} action="swap" highlight onOpen={pick} onAction={pick} />
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            best ? undefined : search.status === "loading" ? (
              <View>
                <RowSkeleton />
                <RowSkeleton />
                <RowSkeleton />
              </View>
            ) : (
              <HubEmpty
                onClear={() => {
                  setQuery("");
                  setChip(isSwap ? "all" : null);
                }}
              />
            )
          }
          ListFooterComponent={search.loadingMore ? <RowSkeleton /> : undefined}
        />

        <Pressable accessibilityRole="button" onPress={onClose} style={styles.cancel}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </View>
    </View>
  );
};
