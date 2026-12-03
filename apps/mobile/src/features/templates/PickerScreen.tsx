import type { ExerciseListItem } from "@mirra/contracts";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { FlatList, StyleSheet, View, type ListRenderItem } from "react-native";

import { PICKER } from "@/content/templates";
import { ExerciseRow, ROW_STRIDE, RowSkeleton } from "@/features/exercise/ExerciseRow";
import { HubEmpty } from "@/features/exercise/HubSections";
import { ChipRow, SearchField } from "@/features/exercise/HubSearch";
import { MUSCLE_CHIPS } from "@/features/exercise/library-item";
import { useExerciseSearch } from "@/features/exercise/use-exercise-search";
import { usePersonSex } from "@/features/person/use-person-sex";
import { haptics } from "@/lib/haptics";
import { grid, layout } from "@/theme/r5";
import { Button, Screen, ScreenHeader, Txt } from "@/ui/kit";

import { useEditorStore } from "./editor-store";
import { useTemplatesStore } from "./templates-store";

const SKELETONS = [0, 1, 2, 3];
const keyOf = (item: ExerciseListItem) => item.canonicalId;
const getItemLayout = (_: unknown, index: number) => ({ length: ROW_STRIDE, offset: ROW_STRIDE * index, index });
const close = () => (router.canGoBack() ? router.back() : router.replace("/templates/new"));

/**
 * Add exercises (r6 §6.2): the hub's search, muscle chips and rows, with a check instead of
 * `+`. Pick any number, then `Add 3`. With `?swap=<row>` it picks one lift and replaces that
 * row (a lift that left the library). Catalog lifts only; nothing is saved here.
 */
export const PickerScreen = () => {
  const { swap } = useLocalSearchParams<{ swap?: string }>();
  const sex = usePersonSex();
  const room = useTemplatesStore((s) => s.limits.maxExercises) - useEditorStore((s) => s.rows.length);
  const max = useTemplatesStore((s) => s.limits.maxExercises);
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState<string | null>(null);
  const [picked, setPicked] = useState<readonly ExerciseListItem[]>([]);
  const [full, setFull] = useState(false);
  const search = useExerciseSearch({ query, muscle: muscle ? [muscle] : [], equipment: [] });
  const pickedIds = useMemo(() => new Set(picked.map(keyOf)), [picked]);

  const toggle = useCallback(
    (item: ExerciseListItem) => {
      if (swap) {
        useEditorStore.getState().swap(swap, item);
        haptics.success();
        close();
        return;
      }
      const has = picked.some((p) => p.canonicalId === item.canonicalId);
      // At the cap a new pick is refused and the footer says why.
      setFull(!has && picked.length >= room);
      if (has) setPicked(picked.filter((p) => p.canonicalId !== item.canonicalId));
      else if (picked.length < room) setPicked([...picked, item]);
    },
    [swap, room, picked],
  );

  const add = () => {
    if (picked.length === 0) return;
    useEditorStore.getState().add(picked);
    close();
  };

  const renderItem = useCallback<ListRenderItem<ExerciseListItem>>(
    ({ item }) => (
      <ExerciseRow
        item={item}
        sex={sex}
        action={swap ? "swap" : "check"}
        checked={pickedIds.has(item.canonicalId)}
        onOpen={toggle}
        onAction={toggle}
      />
    ),
    [sex, swap, pickedIds, toggle],
  );

  const empty =
    search.status === "loading" ? (
      <View>
        {SKELETONS.map((i) => (
          <RowSkeleton key={i} />
        ))}
      </View>
    ) : (
      <HubEmpty
        failed={search.status === "error"}
        onClear={() => {
          if (search.status === "error") void search.refresh();
          setQuery("");
          setMuscle(null);
        }}
      />
    );

  return (
    <Screen
      scroll={false}
      header={<ScreenHeader variant="modal" title={swap ? PICKER.swapTitle : PICKER.title} onBack={close} />}
      footer={
        swap ? undefined : (
          <>
            {full ? (
              <View accessibilityLiveRegion="polite">
                <Txt role="bodySm" ink="body" center>
                  {PICKER.full(max)}
                </Txt>
              </View>
            ) : null}
            <Button label={PICKER.add(picked.length)} disabled={picked.length === 0} onPress={add} />
          </>
        )
      }
    >
      <View style={styles.top}>
        <SearchField value={query} onChange={setQuery} />
        <ChipRow chips={MUSCLE_CHIPS} selected={muscle} onSelect={setMuscle} allLabel="All" a11yPrefix="Filter" />
      </View>
      <FlatList
        data={search.items}
        extraData={pickedIds}
        keyExtractor={keyOf}
        renderItem={renderItem}
        getItemLayout={getItemLayout}
        ListEmptyComponent={empty}
        ListFooterComponent={search.loadingMore ? <RowSkeleton /> : undefined}
        onEndReached={search.loadMore}
        onEndReachedThreshold={0.6}
        initialNumToRender={8}
        windowSize={7}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        style={styles.list}
        contentContainerStyle={styles.listContent}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  top: { gap: layout.gutter, paddingBottom: grid.x4 },
  list: { flex: 1 },
  listContent: { paddingBottom: grid.x4 },
});
