import { router } from "expo-router";
import { History } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { PROGRESS } from "@/content/progress";
import { goalStore } from "@/features/goal/goal-store";
import { GoalTimelineCard } from "@/features/you/GoalTimelineCard";
import { layout, radii, tone } from "@/theme/r5";
import { Enter, ListRow, Screen, ScreenHeader } from "@/ui/kit";

import { pickComparePair } from "./compare-pair";
import { useMirrorBaseline } from "./mirror-baseline";
import { PhotosSection } from "./PhotosSection";
import { useProgressStore } from "./progress-store";
import { useAddPhoto } from "./use-add-photo";
import { useWeightStore } from "./weight-store";
import { WeightHero } from "./WeightHero";

const openCompare = () => router.push("/(tabs)/compare");
const openHistory = () => router.push("/(tabs)/history");

/**
 * Progress (spec r5-revamp §8): "Am I changing?". Lilac weight hero with the one action
 * (`Log weight`), the `History` row right under it (r6: workouts, meals, weight, check-ins),
 * the goal row and the user's own photos (R2, cached on device). Sections rise in once; the hero counts and the trend line draws.
 */
export const ProgressScreen = () => {
  const photos = useProgressStore((s) => s.photos);
  const hasMore = useProgressStore((s) => s.nextCursor !== null);
  const loadingMore = useProgressStore((s) => s.loadingMore);
  const loadMore = useProgressStore((s) => s.loadMore);
  const hydratePhotos = useProgressStore((s) => s.hydrate);
  const mirror = useMirrorBaseline();
  const add = useAddPhoto();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    void hydratePhotos();
  }, [hydratePhotos]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([hydratePhotos(), useWeightStore.getState().hydrate(), goalStore.getState().load()]);
    } finally {
      setRefreshing(false);
    }
  }, [hydratePhotos]);

  const pair = pickComparePair(photos, mirror);

  return (
    <Screen dock refreshing={refreshing} onRefresh={handleRefresh} header={<ScreenHeader variant="root" title={PROGRESS.title} />}>
      <View style={styles.sections}>
        <Enter index={0}>
          <WeightHero />
        </Enter>
        <Enter index={1}>
          <ListRow
            leading={
              <View style={styles.icon}>
                <History size={22} color={tone.text} />
              </View>
            }
            title={PROGRESS.history}
            sub={PROGRESS.historySub}
            accessibilityLabel={PROGRESS.history}
            onPress={openHistory}
          />
        </Enter>
        <Enter index={2}>
          <GoalTimelineCard variant="row" />
        </Enter>
        <Enter index={3}>
          <PhotosSection
            baseline={pair.baseline}
            current={pair.current}
            photos={photos}
            hasMore={hasMore}
            loadingMore={loadingMore}
            onEndReached={() => void loadMore()}
            onCompare={openCompare}
            onAdd={() => void add()}
          />
        </Enter>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  sections: { gap: layout.section },
  icon: {
    width: layout.control,
    height: layout.control,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
});
