import { router, useFocusEffect } from "expo-router";
import type { ReactNode } from "react";
import { useCallback } from "react";
import { StyleSheet, Text, View } from "react-native";

import { profileCopy } from "@/content/profile";
import { useBadgeStore } from "@/features/rank/badge-store";
import { earnedRankId, titleForRank, unlockedSet } from "@/features/rank/rank-meta";
import { teaserView, useStrengthStore } from "@/features/strength";
import { TierBadge } from "@/features/strength-ui";
import { FlameIcon } from "@/features/today/FlameIcon";
import { useStreakStore } from "@/features/today/streak-store";
import { sx } from "@/theme/sx";
import { CapsLabel } from "@/ui/CapsLabel";
import { PressCard } from "@/ui/visual/PressCard";

import { line } from "./you-settings";

const c = profileCopy.you;

const Tile = ({ label, a11y, onPress, children }: { label: string; a11y: string; onPress: () => void; children: ReactNode }) => (
  <PressCard
    accessibilityLabel={a11y}
    onPress={onPress}
    outerStyle={sx("min-w-0 flex-1")}
    style={[sx("h-[126px] justify-between rounded-md bg-surface-container-low p-4"), line.hair]}
  >
    <CapsLabel numberOfLines={1}>{label}</CapsLabel>
    {children}
  </PressCard>
);

/**
 * s70 Rank + Strength tiles. Rank = current check-in streak (crimson flame, P6) + earned tier;
 * Strength = overall tier badge + label (or the locked / add-weight teaser). Both refetch on focus.
 */
export const YouTiles = () => {
  const data = useBadgeStore((s) => s.data);
  const loadBadges = useBadgeStore((s) => s.load);
  const defs = data?.definitions ?? [];
  const rank = titleForRank(defs, earnedRankId(defs, unlockedSet(data?.unlocked ?? []))) ?? c.unranked;
  const streak = useStreakStore((s) => s.checkIn?.current ?? 0);
  const loadStreak = useStreakStore((s) => s.load);

  const overview = useStrengthStore((s) => s.overview);
  const loadStrength = useStrengthStore((s) => s.loadOverview);
  // Workouts and check-ins finished elsewhere change both tiles.
  useFocusEffect(
    useCallback(() => {
      void loadStrength();
      void loadBadges();
      void loadStreak();
    }, [loadBadges, loadStrength, loadStreak]),
  );
  const strength = teaserView(overview);

  return (
    <View style={sx("flex-row gap-3")}>
      <Tile label={c.rank} a11y={`${c.rank}: ${rank}, ${streak} day streak`} onPress={() => router.push("/kinetic-rank")}>
        <View style={sx("flex-row items-center gap-1.5")}>
          <Text style={sx("font-display-metric text-display-metric text-on-surface")}>{streak}</Text>
          <FlameIcon size={26} lit={streak > 0} />
        </View>
        <Text numberOfLines={1} style={sx("font-label-md text-sm text-on-surface")}>
          {rank}
        </Text>
      </Tile>
      <Tile label={c.strength} a11y={`${c.strength}: ${strength.title}`} onPress={() => router.push("/strength")}>
        <View style={sx("flex-row items-center gap-2")}>
          <TierBadge tier={strength.place?.tier ?? null} division={strength.place?.division} pips="none" pt={28} size="sm" />
          <Text numberOfLines={2} style={[sx("min-w-0 font-headline-semi text-headline-sm text-on-surface"), styles.shrink]}>
            {strength.title}
          </Text>
        </View>
        <View style={styles.spacer} />
      </Tile>
    </View>
  );
};

const styles = StyleSheet.create({
  shrink: { flexShrink: 1 },
  /** Stitch `h-4` filler keeps the badge row centred like the rank number. */
  spacer: { height: 16 },
});
