import { router } from "expo-router";
import { ArrowRight, Share2 } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { rankCopy } from "@/content/rank";
import { strengthCopy } from "@/content/strength";
import { StrengthTopBar, TopBarButton } from "@/features/strength/StrengthTopBar";
import { useStreakStore } from "@/features/today/streak-store";
import { color, font, radius, space, type } from "@/theme/tokens";
import { ScreenScroll } from "@/ui/ScreenScroll";
import { PressCard } from "@/ui/visual";

import { useBadgeStore } from "./badge-store";
import { PerkRow } from "./PerkRow";
import { RankPath } from "./RankPath";
import { activeTier, earnedRankId, rankScreenView, rankShareMessage, rankTitle, titleForRank, unlockedSet } from "./rank-meta";
import { StreakRing } from "./StreakRing";

/** Room under the scroll content for the pinned 56 pt CTA. */
const FOOTER_CLEARANCE = 96;

/** s61 Kinetic Rank: streak ring, current tier + chip, 5-node path, next perk, Train today. */
export const KineticRankScreen = () => {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const data = useBadgeStore((s) => s.data);
  const failed = useBadgeStore((s) => s.failed);
  const loadBadges = useBadgeStore((s) => s.load);
  const streak = useStreakStore((s) => s.checkIn);
  const loadStreak = useStreakStore((s) => s.load);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadBadges(), loadStreak()]);
    setRefreshing(false);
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
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StrengthTopBar
        title={rankCopy.headerTitle}
        right={
          <TopBarButton label={rankCopy.shareA11y} onPress={() => void share()}>
            <Share2 size={18} color={color.onSurface} />
          </TopBarButton>
        }
      />
      {!view ? (
        <View style={styles.state}>
          {failed ? (
            <>
              <Text style={styles.stateText}>{strengthCopy.errorTitle}</Text>
              <Pressable accessibilityRole="button" hitSlop={8} onPress={() => void refresh()}>
                <Text style={styles.retry}>{strengthCopy.retry}</Text>
              </Pressable>
            </>
          ) : (
            <ActivityIndicator color={color.primaryFixed} />
          )}
        </View>
      ) : (
        <ScreenScroll refreshing={refreshing} onRefresh={() => void refresh()} dockPad={false} insetTop={false} style={styles.root}>
          <View style={styles.hero}>
            <StreakRing streak={current} pct={view.ringPct} />
            <View style={styles.tierRow}>
              <Text style={styles.tier}>{view.title}</Text>
              <View style={styles.chip}>
                <Text style={styles.chipText}>{view.chip}</Text>
              </View>
            </View>
          </View>
          <RankPath nodes={view.nodes} earnedLevel={view.earnedLevel} />
          {view.perk ? (
            <View style={styles.perk}>
              <PerkRow line={view.perk.line} blurb={view.perk.blurb} />
            </View>
          ) : null}
          <View style={{ height: FOOTER_CLEARANCE }} />
        </ScreenScroll>
      )}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <PressCard accessibilityLabel={rankCopy.cta} onPress={() => router.replace("/(tabs)/today")} style={styles.cta}>
          <Text style={styles.ctaText}>{rankCopy.cta}</Text>
          <ArrowRight size={18} color={color.onPrimaryFixed} />
        </PressCard>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.background },
  hero: { marginTop: space.md, marginBottom: space.xl, alignItems: "center" },
  tierRow: { marginTop: space.md, flexDirection: "row", alignItems: "center", gap: space.sm },
  tier: { fontFamily: font.labelBold, fontSize: type.labelLg.size, lineHeight: type.labelLg.line, color: color.onSurface },
  chip: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.full, backgroundColor: color.secondary },
  chipText: { fontVariant: ["tabular-nums"], fontFamily: font.label, fontSize: type.labelMd.size, lineHeight: type.labelMd.line, color: color.onSecondaryFixed },
  perk: { marginTop: space.lg },
  state: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.sm },
  stateText: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.onSurfaceVariant },
  retry: { fontFamily: font.bodySemi, fontSize: 14, lineHeight: 20, color: color.primaryFixed },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.margin,
    paddingTop: space.sm,
    backgroundColor: color.background,
  },
  cta: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    borderRadius: radius.full,
    backgroundColor: color.primaryFixed,
  },
  ctaText: { fontFamily: font.labelBold, fontSize: type.labelLg.size, lineHeight: type.labelLg.line, color: color.onPrimaryFixed },
});
