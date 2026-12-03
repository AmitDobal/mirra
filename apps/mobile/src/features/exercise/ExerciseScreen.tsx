import type { ExerciseListItem } from "@mirra/contracts";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
  type ListRenderItem,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useProfileSex } from "@/features/exercise/body-map/use-profile-sex";
import { MyWorkoutsRail } from "@/features/templates/MyWorkoutsRail";
import { useTodayStore } from "@/features/today/today-store";
import { grid, layout, radii, tone } from "@/theme/r5";
import {
  Enter,
  ScreenHeader,
  Txt,
  screenLayout,
  useDockInFlow,
} from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

import { GENERIC_STEPS } from "./catalog";
import { openExerciseDetail } from "./exercise-routes";
import { ExerciseRow, ROW_STRIDE, RowSkeleton } from "./ExerciseRow";
import { HubEmpty, SectionLabel, TodayRow } from "./HubSections";
import { ChipRow, RecentRow, SearchField } from "./HubSearch";
import {
  EQUIPMENT_CHIPS,
  MUSCLE_CHIPS,
  entryFromLibrary,
} from "./library-item";
import { useExerciseSearch } from "./use-exercise-search";
import { useExerciseSheet } from "./use-exercise-sheet";
import { useNotice } from "./use-notice";
import { useRecentSearches } from "./use-recent-searches";

const SKELETONS = [0, 1, 2, 3];
const keyOf = (item: ExerciseListItem) => item.canonicalId;

/**
 * Exercise hub (r5, spec §8): one job, find a lift. Fixed header, search and filters; the
 * list is the one scroll container. Today's session is the lime card at the top of it.
 * A filter change cross-fades the list once (160 ms); rows never stagger while you read.
 */
export const ExerciseScreen = () => {
  const insets = useSafeAreaInsets();
  const pad = screenLayout({
    insets,
    hasHeader: true,
    hasFooter: false,
    dock: true,
    dockInFlow: useDockInFlow(),
  });
  const reduced = useReducedMotion();
  const fade = useSharedValue(1);
  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.value }));
  const sex = useProfileSex() === "female" ? "female" : "male";
  const workout = useTodayStore((s) => s.workout);
  const hydrate = useTodayStore((s) => s.hydrate);
  const { notice, show } = useNotice();
  const { openAdd, addEntry, sheet } = useExerciseSheet(workout, show);
  const { recent, remember } = useRecentSearches();

  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState<string | null>(null);
  const [gear, setGear] = useState<string | null>(null);
  const [headerH, setHeaderH] = useState(0);
  const search = useExerciseSearch({
    query,
    muscle: muscle ? [muscle] : [],
    equipment: gear ? [gear] : [],
  });

  useFocusEffect(
    useCallback(() => {
      void hydrate({ keepSelection: true });
    }, [hydrate]),
  );

  // A new search starts at the top (results, then "For today" when back to browsing).
  const listRef = useRef<FlatList<ExerciseListItem>>(null);
  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
    if (reduced) return;
    fade.value = 0.3;
    fade.value = withTiming(1, {
      duration: DUR.quick,
      easing: Easing.out(Easing.cubic),
    });
  }, [search.settledQuery, muscle, gear, reduced, fade]);

  const browsing = !search.settledQuery.trim() && !muscle && !gear;
  const exercises = workout?.exercises ?? [];

  const onOpen = useCallback(
    (item: ExerciseListItem) => {
      if (query.trim()) remember(query);
      openExerciseDetail({ libraryId: item.canonicalId });
    },
    [query, remember],
  );
  const onAdd = useCallback(
    (item: ExerciseListItem) => {
      if (query.trim()) remember(query);
      void addEntry(entryFromLibrary(item, GENERIC_STEPS));
    },
    [query, remember, addEntry],
  );
  const clearAll = useCallback(() => {
    setQuery("");
    setMuscle(null);
    setGear(null);
  }, []);

  const renderItem = useCallback<ListRenderItem<ExerciseListItem>>(
    ({ item }) => (
      <ExerciseRow
        item={item}
        sex={sex}
        action="plus"
        onOpen={onOpen}
        onAction={onAdd}
      />
    ),
    [sex, onOpen, onAdd],
  );
  const getItemLayout = useCallback(
    (_: unknown, index: number) => ({
      length: ROW_STRIDE,
      offset: headerH + ROW_STRIDE * index,
      index,
    }),
    [headerH],
  );
  const onRefresh = useCallback(async () => {
    await Promise.all([search.refresh(), hydrate({ keepSelection: true })]);
  }, [search, hydrate]);

  const header = useMemo(
    () => (
      <View onLayout={(e) => setHeaderH(e.nativeEvent.layout.height)}>
        {notice ? (
          <View accessibilityLiveRegion="polite" style={styles.notice}>
            <Txt role="bodySm" ink="strong">
              {notice}
            </Txt>
          </View>
        ) : null}
        {!query && recent.length ? (
          <View style={styles.block}>
            <RecentRow recent={recent} onPick={setQuery} />
          </View>
        ) : null}
        {browsing ? <MyWorkoutsRail /> : null}
        {browsing && workout && exercises.length > 0 ? (
          <TodayRow
            title={workout.title}
            minutes={workout.durationMin}
            exercises={exercises}
            onOpen={(e) => openExerciseDetail({ exerciseId: e.id })}
            onAdd={openAdd}
          />
        ) : null}
        <SectionLabel
          left={browsing ? "All exercises" : "Results"}
          right={search.status === "ready" ? String(search.total) : undefined}
        />
      </View>
    ),
    [
      notice,
      query,
      recent,
      browsing,
      workout,
      exercises,
      openAdd,
      search.status,
      search.total,
    ],
  );

  const empty =
    search.status === "loading" ? (
      <View>
        {SKELETONS.map((i) => (
          <RowSkeleton key={i} />
        ))}
      </View>
    ) : search.status === "error" ? (
      <HubEmpty failed onClear={() => void search.refresh()} />
    ) : (
      <HubEmpty onClear={clearAll} />
    );

  return (
    <View style={[styles.root, { paddingTop: pad.topPad }]}>
      <View style={styles.top}>
        <ScreenHeader variant="root" title="Exercises" />
        <Enter index={0}>
          <SearchField
            value={query}
            onChange={setQuery}
            onSubmit={() => remember(query)}
          />
        </Enter>
        <Enter index={1} style={styles.filters}>
          <ChipRow
            chips={MUSCLE_CHIPS}
            selected={muscle}
            onSelect={setMuscle}
            allLabel="All"
            a11yPrefix="Filter"
          />
          <ChipRow
            chips={EQUIPMENT_CHIPS}
            selected={gear}
            onSelect={setGear}
            variant="outline"
            a11yPrefix="Filter"
          />
        </Enter>
      </View>

      <Animated.View style={[styles.flex1, fadeStyle]}>
        <FlatList
          ref={listRef}
          data={search.items}
          keyExtractor={keyOf}
          renderItem={renderItem}
          getItemLayout={getItemLayout}
          ListHeaderComponent={header}
          ListEmptyComponent={empty}
          ListFooterComponent={search.loadingMore ? <RowSkeleton /> : undefined}
          onEndReached={search.loadMore}
          onEndReachedThreshold={0.6}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={7}
          removeClippedSubviews
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: layout.margin,
            paddingBottom: pad.bodyBottom,
          }}
          refreshControl={
            <RefreshControl
              refreshing={search.refreshing}
              onRefresh={() => void onRefresh()}
              tintColor={tone.accent}
              colors={[tone.accent]}
              progressBackgroundColor={tone.cardRaised}
            />
          }
        />
      </Animated.View>
      {sheet}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tone.canvas },
  flex1: { flex: 1 },
  top: {
    paddingHorizontal: layout.margin,
    gap: layout.gutter,
    paddingBottom: grid.x4,
  },
  filters: { gap: grid.x2 },
  block: { marginBottom: layout.section },
  notice: {
    marginBottom: grid.x4,
    borderRadius: radii.thumb,
    padding: grid.x3,
    backgroundColor: tone.cardRaised,
  },
});
