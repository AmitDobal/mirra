import { router } from "expo-router";
import { BarChart3, ChevronRight, ImagePlus } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";

import { PROGRESS } from "@/content/progress";
import { goalStore } from "@/features/goal/goal-store";
import { GoalTimelineCard } from "@/features/you/GoalTimelineCard";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { ScreenScroll } from "@/ui/ScreenScroll";
import { PressCard } from "@/ui/visual/PressCard";

import { CheckInRail } from "./CheckInRail";
import { pickComparePair } from "./compare-pair";
import { useMirrorBaseline } from "./mirror-baseline";
import { ProgressHero } from "./ProgressHero";
import { useProgressStore } from "./progress-store";
import { useAddPhoto } from "./use-add-photo";
import { useWeightStore } from "./weight-store";
import { WeightTile } from "./WeightTile";

const openCompare = () => router.push("/(tabs)/compare");
const openHistory = () => router.push("/(tabs)/history");

/**
 * S55 Progress v3 (AMI-206): photo pair first (drag to compare), Weight + Goal twin tiles,
 * check-in rail (pages of 10), one history row. Photos are the user's own (R2, cached on device).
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

  const handleAdd = () => void add();
  const pair = pickComparePair(photos, mirror);

  return (
    <ScreenScroll refreshing={refreshing} onRefresh={handleRefresh}>
      <View style={sx("gap-space-lg pt-3")}>
        <View style={sx("flex-row items-center justify-between")}>
          <Text accessibilityRole="header" style={sx("font-headline text-headline-lg text-on-surface")}>
            {PROGRESS.title}
          </Text>
          <PressCard
            accessibilityLabel={PROGRESS.addPhoto}
            onPress={handleAdd}
            style={sx("h-10 w-10 items-center justify-center rounded-full bg-primary-fixed")}
          >
            <ImagePlus size={20} color={color.onPrimaryFixed} />
          </PressCard>
        </View>

        <ProgressHero baseline={pair.baseline} current={pair.current} onCompare={openCompare} onAdd={handleAdd} />

        <View style={sx("flex-row gap-3")}>
          <WeightTile />
          <GoalTimelineCard variant="tile" />
        </View>

        <CheckInRail
          photos={photos}
          hasMore={hasMore}
          loadingMore={loadingMore}
          onEndReached={() => void loadMore()}
          onOpen={openCompare}
        />

        <PressCard
          accessibilityLabel={PROGRESS.history}
          onPress={openHistory}
          style={sx("h-[72px] flex-row items-center gap-3 rounded-md border border-surface-container-high bg-surface-container-low px-space-md")}
        >
          <View style={sx("h-12 w-12 items-center justify-center rounded-full bg-surface-container-high")}>
            <BarChart3 size={22} color={color.onSurface} />
          </View>
          <View style={sx("min-w-0 flex-1")}>
            <Text style={sx("font-headline-semi text-headline-sm text-on-surface")} numberOfLines={1}>
              {PROGRESS.history}
            </Text>
            <Text style={sx("font-body text-body-sm text-on-surface-variant")} numberOfLines={1}>
              {PROGRESS.historySub}
            </Text>
          </View>
          <ChevronRight size={20} color={color.outline} />
        </PressCard>
      </View>
    </ScreenScroll>
  );
};
