import type { ExerciseListItem, LibraryEquipmentId, MuscleId } from "@mirra/contracts";
import { X } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, View, useWindowDimensions, type ListRenderItem } from "react-native";
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MUSCLE_LABEL } from "@/features/anatomy/muscle-ids";
import { useProfileSex } from "@/features/exercise/body-map/use-profile-sex";
import type { PlanExercise } from "@/lib/api";
import { getLibraryExercise } from "@/lib/api/exercise-library";
import { layout, tone } from "@/theme/r5";
import { Tag, Txt } from "@/ui/kit";
import { DUR, EASE } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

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

const drawer = Easing.bezier(...EASE.drawer);
/** Spec §4.6: a sheet is never taller than 85% of the screen. */
const SHEET_HEIGHT = 0.85;

/**
 * Swap / add sheet: the hub's server search, chips and result cards. It slides from the
 * bottom edge and leaves the same way (spec §7.2 Sheet); reduced motion fades only.
 * The last mode stays mounted while the sheet leaves, so the content does not blank mid-exit.
 */
export const SwapAddSheet = ({ mode, session, owned, onClose, onSelect }: Props) => {
  const reduced = useReducedMotion();
  const { height } = useWindowDimensions();
  const [shown, setShown] = useState<SheetMode | null>(mode);
  const t = useSharedValue(0);

  useEffect(() => {
    if (mode) {
      setShown(mode);
      t.value = withTiming(1, { duration: reduced ? DUR.quick : DUR.settle, easing: drawer });
      return;
    }
    t.value = withTiming(0, { duration: reduced ? DUR.quick : DUR.enter, easing: drawer }, (done) => {
      if (done) runOnJS(setShown)(null);
    });
  }, [mode, reduced, t]);

  const backdrop = useAnimatedStyle(() => ({ opacity: t.value }));
  const panel = useAnimatedStyle(() => ({
    opacity: reduced ? t.value : 1,
    transform: [{ translateY: reduced ? 0 : (1 - t.value) * height }],
  }));

  if (!shown) return null;
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.root}>
        {/* Backdrop is a sibling of the panel: an accessible parent would hide the sheet from VoiceOver. */}
        <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, backdrop]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" onPress={onClose} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <Animated.View accessibilityViewIsModal style={[{ height: height * SHEET_HEIGHT }, panel]}>
          <SheetBody
            key={shown.kind === "swap" ? shown.exercise.id : "add"}
            mode={shown}
            session={session}
            owned={owned}
            onClose={onClose}
            onSelect={onSelect}
          />
        </Animated.View>
      </View>
    </Modal>
  );
};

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
    <View style={[styles.sheet, styles.flex1, { paddingBottom: Math.max(insets.bottom, layout.footerMin) }]}>
      <View style={styles.grabber} />
      <View style={styles.header}>
        <Txt role="heading" header fit style={styles.flex1}>
          {isSwap ? "Swap exercise" : "Add exercise"}
        </Txt>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          style={({ pressed }) => [styles.closeBtn, pressed ? styles.pressed : null]}
        >
          <X size={20} color={tone.text} />
        </Pressable>
      </View>

      {target ? (
        <View
          accessible
          accessibilityLabel={`Replacing ${target.name}, ${target.targetSets} sets of ${target.targetReps}${muscleName ? `, ${muscleName}` : ""}`}
          style={styles.replacing}
        >
          <Txt role="bodySm" ink="muted">
            Replacing
          </Txt>
          <Txt role="buttonSm" ink="strong" numberOfLines={1} style={styles.flex1}>
            {target.name}
          </Txt>
          <Txt role="bodySm" ink="muted" numberOfLines={1}>
            {`${target.targetSets} sets`}
          </Txt>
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
              <View style={styles.best}>
                <Tag label="Best match" tone="lime" />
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
    </View>
  );
};
