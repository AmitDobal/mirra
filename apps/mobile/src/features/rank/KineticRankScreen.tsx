import { router, useIsFocused } from "expo-router";
import { ArrowRight, Gift, Share2 } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Share, StyleSheet, View, useWindowDimensions } from "react-native";

import { rankCopy } from "@/content/rank";
import { strengthCopy } from "@/content/strength";
import { StrengthTopBar, TopBarButton } from "@/features/strength/StrengthTopBar";
import { useStreakStore } from "@/features/today/streak-store";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Button, Card, EmptyState, Enter, Screen, Tag, Txt, Volt, buttonInk } from "@/ui/kit";

import { useBadgeStore } from "./badge-store";
import { RankPath } from "./RankPath";
import { activeTier, earnedRankId, rankScreenView, rankShareMessage, rankTitle, titleForRank, unlockedSet } from "./rank-meta";
import { StreakRing } from "./StreakRing";

/**
 * Kinetic Rank (spec r5-revamp §8): "Keep my streak". The streak counts up inside a ring
 * that fills toward the next rank, the five ranks sit in one row, and the next reward is
 * said in full (it used to be a row nobody knew they could tap, audit P-07). A rank unlocked
 * since the last visit: its node pops and Volt celebrates. One action: `Train today`.
 */
export const KineticRankScreen = () => {
  const focused = useIsFocused();
  const { height } = useWindowDimensions();
  const [refreshing, setRefreshing] = useState(false);
  const [unlockedNow, setUnlockedNow] = useState(false);
  const data = useBadgeStore((s) => s.data);
  const failed = useBadgeStore((s) => s.failed);
  const loadBadges = useBadgeStore((s) => s.load);
  const streak = useStreakStore((s) => s.checkIn);
  const loadStreak = useStreakStore((s) => s.load);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([loadBadges(), loadStreak()]);
    } finally {
      setRefreshing(false);
    }
  }, [loadBadges, loadStreak]);

  useEffect(() => {
    void loadBadges();
    void loadStreak();
  }, [loadBadges, loadStreak]);

  const unlocked = data ? unlockedSet(data.unlocked) : new Set<string>();
  const current = streak?.current ?? 0;

  const share = async () => {
    if (!data) return;
    const active = activeTier(data.definitions, unlocked);
    const message = rankShareMessage({
      currentTitle: titleForRank(data.definitions, earnedRankId(data.definitions, unlocked)),
      streak: current,
      bestStreak: data.bestStreak,
      next: active ? { title: rankTitle(active.def), thresholdDays: active.def.thresholdDays } : null,
    });
    try {
      await Share.share({ title: rankCopy.shareTitle, message });
    } catch {
      Alert.alert(rankCopy.shareFailed);
    }
  };

  const view = data ? rankScreenView(data.definitions, unlocked, current) : null;

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={view ? refresh : undefined}
      header={
        <StrengthTopBar
          title={rankCopy.headerTitle}
          right={
            view ? (
              <TopBarButton label={rankCopy.shareA11y} onPress={() => void share()}>
                <Share2 size={20} color={tone.text} />
              </TopBarButton>
            ) : undefined
          }
        />
      }
      footer={
        <Button
          label={rankCopy.cta}
          icon={<ArrowRight size={20} color={buttonInk("primary")} />}
          onPress={() => router.replace("/(tabs)/today")}
        />
      }
    >
      {!view ? (
        failed ? (
          <EmptyState pose="sad" title={strengthCopy.errorTitle} action={{ label: strengthCopy.retry, onPress: () => void refresh() }} />
        ) : (
          <View style={styles.state}>
            <ActivityIndicator color={tone.accent} />
          </View>
        )
      ) : (
        <View style={styles.sections}>
          <Enter index={0}>
            <View style={styles.hero}>
              <StreakRing streak={current} pct={view.ringPct} size={height < 700 ? 152 : 184} />
              <View style={styles.titleRow}>
                {unlockedNow ? <Volt pose="celebrate" size={56} bump={1} paused={!focused} /> : null}
                <View style={styles.titleCopy}>
                  {/* No rank yet: the way to the first one is the headline, never `Unranked`. */}
                  <Txt role="heading" header center={!unlockedNow} numberOfLines={1}>
                    {unlockedNow ? rankCopy.unlocked(view.title) : view.earnedLevel > 0 ? view.title : view.chip}
                  </Txt>
                  {view.earnedLevel > 0 ? (
                    <View style={unlockedNow ? styles.tagStart : styles.tagCenter}>
                      <Tag tone="lilac" label={view.chip} />
                    </View>
                  ) : null}
                </View>
              </View>
            </View>
          </Enter>
          <Enter index={1}>
            <RankPath nodes={view.nodes} earnedLevel={view.earnedLevel} onUnlock={() => setUnlockedNow(true)} />
          </Enter>
          {view.perk ? (
            <Enter index={2}>
              <Card>
                <View accessible accessibilityRole="text" accessibilityLabel={`${rankCopy.nextPerk}: ${view.perk.line}. ${view.perk.blurb}`} style={styles.perk}>
                  <View style={styles.icon}>
                    <Gift size={22} color={tone.text} />
                  </View>
                  <View style={styles.perkCopy}>
                    <Txt role="label">{rankCopy.nextPerk}</Txt>
                    <Txt role="subhead" numberOfLines={2}>
                      {view.perk.line}
                    </Txt>
                    <Txt role="bodySm" ink="muted">
                      {view.perk.blurb}
                    </Txt>
                  </View>
                </View>
              </Card>
            </Enter>
          ) : null}
        </View>
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  sections: { gap: layout.section },
  hero: { alignItems: "center", gap: grid.x4 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: grid.x3 },
  titleCopy: { flexShrink: 1, gap: grid.x2 },
  tagCenter: { flexDirection: "row", justifyContent: "center" },
  tagStart: { flexDirection: "row" },
  state: { flex: 1, minHeight: 240, alignItems: "center", justifyContent: "center" },
  perk: { flexDirection: "row", alignItems: "flex-start", gap: grid.x3 },
  perkCopy: { minWidth: 0, flex: 1, gap: grid.x1 },
  icon: {
    width: layout.control,
    height: layout.control,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
});
