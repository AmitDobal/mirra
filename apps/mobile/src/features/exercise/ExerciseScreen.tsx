import type { ExerciseListItem } from "@mirra/contracts";
import { router, useFocusEffect } from "expo-router";
import { CalendarDays, WifiOff } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View, type ListRenderItem } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useProfileSex } from "@/features/exercise/body-map/use-profile-sex";
import { useTodayStore } from "@/features/today/today-store";
import { color, font, radius, space } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";

import { GENERIC_STEPS } from "./catalog";
import { openExerciseDetail } from "./exercise-routes";
import { ExerciseRow, ROW_STRIDE, RowSkeleton } from "./ExerciseRow";
import { HubEmpty, SectionLabel, TodayRow } from "./HubSections";
import { ChipRow, RecentRow, SearchField } from "./HubSearch";
import { EQUIPMENT_CHIPS, MUSCLE_CHIPS, entryFromLibrary } from "./library-item";
import { useExerciseSearch } from "./use-exercise-search";
import { useExerciseSheet } from "./use-exercise-sheet";
import { useNotice } from "./use-notice";
import { useRecentSearches } from "./use-recent-searches";

const SKELETONS = [0, 1, 2, 3];
const keyOf = (item: ExerciseListItem) => item.canonicalId;

/** S25b Exercise hub v2: search-first library (300+ lifts) with today's lifts one tap away. */
export const ExerciseScreen = () => {
  const insets = useSafeAreaInsets();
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
  }, [search.settledQuery, muscle, gear]);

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
    ({ item }) => <ExerciseRow item={item} sex={sex} action="plus" onOpen={onOpen} onAction={onAdd} />,
    [sex, onOpen, onAdd],
  );
  const getItemLayout = useCallback(
    (_: unknown, index: number) => ({ length: ROW_STRIDE, offset: headerH + ROW_STRIDE * index, index }),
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
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}
        {!query && recent.length ? (
          <View style={styles.block}>
            <RecentRow recent={recent} onPick={setQuery} />
          </View>
        ) : null}
        {browsing && workout && exercises.length > 0 ? (
          <TodayRow
            title={workout.title}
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
    [notice, query, recent, browsing, workout, exercises, openAdd, search.status, search.total],
  );

  const empty =
    search.status === "loading" ? (
      <View>
        {SKELETONS.map((i) => (
          <RowSkeleton key={i} />
        ))}
      </View>
    ) : search.status === "error" ? (
      <HubEmpty
        title="Can't load exercises"
        body="Check your connection and try again."
        action="Try again"
        icon={<WifiOff size={24} color={color.onSurfaceVariant} />}
        onClear={() => void search.refresh()}
      />
    ) : (
      <HubEmpty onClear={clearAll} />
    );

  return (
    <View style={[styles.root, { paddingTop: insets.top + space.lg }]}>
      <View style={styles.top}>
        <View style={styles.headRow}>
          <View style={styles.flex1}>
            <View style={styles.eyebrow}>
              <View style={styles.dot} />
              <CapsLabel tone="lime">Exercise</CapsLabel>
            </View>
            <Text style={styles.title} accessibilityRole="header">
              Exercises
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to Today"
            onPress={() => router.replace("/(tabs)/today")}
            style={styles.iconBtn}
          >
            <CalendarDays size={18} color={color.onSurface} />
          </Pressable>
        </View>
        <SearchField value={query} onChange={setQuery} onSubmit={() => remember(query)} />
        <ChipRow chips={MUSCLE_CHIPS} selected={muscle} onSelect={setMuscle} allLabel="All" a11yPrefix="Filter" />
        <ChipRow chips={EQUIPMENT_CHIPS} selected={gear} onSelect={setGear} variant="outline" a11yPrefix="Filter" />
      </View>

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
        contentContainerStyle={{ paddingHorizontal: space.margin, paddingBottom: space.dockClearance + insets.bottom }}
        refreshControl={
          <RefreshControl
            refreshing={search.refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={color.primaryFixed}
            colors={[color.primaryFixed]}
            progressBackgroundColor={color.surfaceContainerHigh}
          />
        }
      />
      {sheet}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.surface },
  flex1: { flex: 1 },
  top: { paddingHorizontal: space.margin, gap: 12, paddingBottom: space.md },
  headRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  eyebrow: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.primaryFixed },
  title: { fontFamily: font.headline, fontSize: 28, lineHeight: 34, letterSpacing: -0.56, color: color.onSurface },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: color.outlineVariant,
    backgroundColor: color.surfaceContainerHigh,
  },
  block: { marginBottom: space.lg },
  notice: { marginBottom: space.md, borderRadius: radius.DEFAULT, padding: 12, backgroundColor: color.surfaceContainerHighest },
  noticeText: { fontFamily: font.bodyMedium, fontSize: 13, color: color.onSurface },
});
