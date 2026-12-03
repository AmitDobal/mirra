import { router, useFocusEffect } from "expo-router";
import type { ReactNode } from "react";
import { useCallback } from "react";
import { StyleSheet, Text, View } from "react-native";

import { profileCopy } from "@/content/profile";
import { useBadgeStore } from "@/features/rank/badge-store";
import { rankScreenView, unlockedSet } from "@/features/rank/rank-meta";
import { teaserView, useStrengthStore } from "@/features/strength";
import { TierBadge } from "@/features/strength-ui";
import { FlameIcon } from "@/features/today/FlameIcon";
import { useStreakStore } from "@/features/today/streak-store";
import { grid, text, tone } from "@/theme/r5";
import { Card, Txt } from "@/ui/kit";
import { useCountUp } from "@/ui/motion/micro";

const c = profileCopy.you;

type TileProps = { readonly label: string; readonly a11y: string; readonly onPress: () => void; readonly children: ReactNode };

const Tile = ({ label, a11y, onPress, children }: TileProps) => (
  <Card onPress={onPress} accessibilityLabel={a11y} style={styles.cell}>
    <View style={styles.tile}>
      <Txt role="label" numberOfLines={1}>
        {label}
      </Txt>
      {children}
    </View>
  </Card>
);

const StreakNumber = ({ streak }: { readonly streak: number }) => {
  const shown = useCountUp(streak);
  return (
    <View style={styles.baseline}>
      <Text maxFontSizeMultiplier={1.3} style={[text.metric, { color: tone.text }]}>
        {shown}
      </Text>
      <Txt role="bodySm" ink="muted">
        {c.streakDays(streak)}
      </Txt>
      <FlameIcon size={22} lit />
    </View>
  );
};

/**
 * Streak + Strength tiles (audit Y-02). Streak: the day count with the flame and the way to
 * the next rank (`3/7 to Spark`); no streak = `Start a streak`, never `0 Unranked`. Strength:
 * the badge above the label, so `3/8 to unlock` never wraps beside it. Both refetch on focus.
 */
export const YouTiles = () => {
  const data = useBadgeStore((s) => s.data);
  const loadBadges = useBadgeStore((s) => s.load);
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

  const rank = data ? rankScreenView(data.definitions, unlockedSet(data.unlocked), streak) : null;
  const strength = teaserView(overview);

  return (
    <View style={styles.row}>
      <Tile label={c.rank} a11y={`Rank: ${streak} day streak${rank ? `, ${rank.chip}` : ""}`} onPress={() => router.push("/kinetic-rank")}>
        {streak > 0 ? (
          <StreakNumber streak={streak} />
        ) : (
          <Txt role="subhead" numberOfLines={1} fit>
            {c.startStreak}
          </Txt>
        )}
        {rank ? (
          <Txt role="bodySm" ink="muted" numberOfLines={1}>
            {rank.chip}
          </Txt>
        ) : null}
      </Tile>
      <Tile label={c.strength} a11y={`${c.strength}: ${strength.title}`} onPress={() => router.push("/strength")}>
        <View style={styles.badge}>
          <TierBadge tier={strength.place?.tier ?? null} division={strength.place?.division} pips="none" pt={32} size="sm" />
        </View>
        <Txt role="subhead" numberOfLines={1} fit>
          {strength.title}
        </Txt>
      </Tile>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: grid.x3 },
  cell: { flex: 1 },
  tile: { minHeight: 96, gap: grid.x2 },
  baseline: { flexDirection: "row", alignItems: "baseline", gap: grid.x1 },
  badge: { alignItems: "flex-start" },
});
