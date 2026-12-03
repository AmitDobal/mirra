import { router } from "expo-router";
import { MoreHorizontal, Scale } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { Alert, BackHandler, Pressable, StyleSheet, View } from "react-native";

import { goalCopy } from "@/content/goal";
import { profileCopy } from "@/content/profile";
import { LogWeightSheet } from "@/features/progress/LogWeightSheet";
import { useWeightStore } from "@/features/progress/weight-store";
import { ProfileEditSheet } from "@/features/you/ProfileEditSheet";
import type { EditableField } from "@/features/you/profile-fields";
import type { PrefsSource, ProfileSource } from "@/features/you/profile-format";
import { useProfileEdit } from "@/features/you/use-profile-edit";
import { useMeStore } from "@/stores/me-store";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Button, EmptyState, Enter, ListRow, Screen, ScreenHeader, Sheet, Txt, buttonInk } from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";

import { goalStore } from "./goal-store";
import { badgesV3, chartInfoText, goalHeroV3, ringsV3, statTilesV3 } from "./goal-v3";
import { GoalHero } from "./GoalHero";
import { AdherenceRings, MilestoneList } from "./GoalLists";
import { GoalChartCard, GoalStats } from "./GoalSections";
import { useGoalView } from "./use-goal-view";

const c = goalCopy.screen;

/** Back with no history (cold deep link) → You tab, never an app exit. */
const goBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/you");
};

/**
 * Goal (spec r5-revamp §8): "When do I get there?". Lime date hero (days left count up), the
 * chart draws once, Start / Now / To go, milestones, last 28 days. One action, `Log weight`,
 * in the sticky zone, so nothing is cut by it (audit P-03). Edit goal and restart live in the
 * `More` sheet. Data: `goal-store` (SWR + ETag); every goal input invalidates it.
 */
export const GoalScreen = () => {
  const { view, status, data, refresh } = useGoalView();
  const [refreshing, setRefreshing] = useState(false);
  const [weightOpen, setWeightOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState<EditableField | null>(null);
  const logWeight = useWeightStore((s) => s.logWeight);
  const weightSaving = useWeightStore((s) => s.logging);
  const lastKg = useWeightStore((s) => s.entries[0]?.kg ?? null);
  const me = useMeStore((s) => s.me);
  const edit = useProfileEdit();
  const profile = (me?.profile ?? null) as ProfileSource | null;
  const prefs = (me?.preferences ?? null) as PrefsSource | null;

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (router.canGoBack()) return false;
      router.replace("/(tabs)/you");
      return true;
    });
    return () => sub.remove();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  const onSaveWeight = async (kg: number) => {
    // weight-store invalidates the goal after the API write; the screen updates in place.
    if (await logWeight(kg)) setWeightOpen(false);
  };

  const doRestart = async () => {
    const out = await goalStore.getState().restart();
    if (out === "rate_limited") Alert.alert(c.restart, c.restartLimited);
    else if (out === "error") Alert.alert(c.restart, c.restartFailed);
  };
  const askRestart = () =>
    Alert.alert(c.restartTitle, c.restartBody, [
      { text: c.cancel, style: "cancel" },
      { text: c.restartConfirm, onPress: () => void doRestart() },
    ]);
  /** Close the menu first: iOS drops a modal presented while another is dismissing. */
  const pick = (run: () => void) => () => {
    setMenuOpen(false);
    setTimeout(run, DUR.enter + 60);
  };

  const hasPlan = view.layout !== "empty";
  const tiles = statTilesV3(data, view);
  const badges = badgesV3(data, view);
  const rings = ringsV3(data?.adherence);

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={onRefresh}
      header={
        <ScreenHeader
          title={c.title}
          onBack={goBack}
          backLabel={c.back}
          trailing={
            hasPlan ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={c.more}
                onPress={() => setMenuOpen(true)}
                style={({ pressed }) => [styles.round, pressed ? styles.pressed : null]}
              >
                <MoreHorizontal size={22} color={tone.text} />
              </Pressable>
            ) : undefined
          }
        />
      }
      footer={
        hasPlan ? (
          <View style={styles.footer}>
            <Button
              label={c.logWeight}
              icon={<Scale size={20} color={buttonInk("primary")} />}
              iconLeading
              onPress={() => setWeightOpen(true)}
            />
            <Txt role="caption" center>
              {goalCopy.v3.disclaimer}
            </Txt>
          </View>
        ) : undefined
      }
    >
      {!data && status === "loading" ? (
        <View accessible accessibilityLabel={goalCopy.card.loading} style={styles.sections}>
          <View style={[styles.block, styles.heroBlock]} />
          <View style={[styles.block, styles.chartBlock]} />
        </View>
      ) : null}
      {!data && status === "error" ? (
        <EmptyState pose="sad" title={c.errorTitle} action={{ label: c.retry, onPress: () => void refresh() }} />
      ) : null}
      {data && !hasPlan ? <EmptyState pose="think" title={c.emptyTitle} hint={c.emptyBody} /> : null}
      {hasPlan ? (
        <View style={styles.sections}>
          <Enter index={0}>
            <GoalHero hero={goalHeroV3(data, view)} status={view.status} />
          </Enter>
          {view.chart ? (
            <Enter index={1}>
              <GoalChartCard chart={view.chart} info={chartInfoText(view)} />
            </Enter>
          ) : null}
          {tiles ? (
            <Enter index={2}>
              <GoalStats tiles={tiles} />
            </Enter>
          ) : null}
          {badges.length ? (
            <Enter index={3}>
              <MilestoneList badges={badges} />
            </Enter>
          ) : null}
          <Enter index={4}>
            <AdherenceRings rings={rings} />
          </Enter>
        </View>
      ) : null}

      <Sheet visible={menuOpen} title={goalCopy.v3.menuTitle} onClose={() => setMenuOpen(false)}>
        <ListRow
          title={view.showSetGoal ? c.setGoal : profileCopy.rows.goalWeightKg}
          sub={goalCopy.v3.editWeightSub}
          onPress={pick(() => setEditing("goalWeightKg"))}
        />
        {view.showSetGoal ? null : (
          <ListRow title={profileCopy.rows.pace} sub={goalCopy.v3.editPaceSub} onPress={pick(() => setEditing("pace"))} />
        )}
        <ListRow title={c.restart} sub={goalCopy.v3.restartSub} onPress={pick(askRestart)} />
      </Sheet>
      <LogWeightSheet
        visible={weightOpen}
        saving={weightSaving}
        initialKg={lastKg ?? (data?.trendKg != null ? Math.round(data.trendKg * 10) / 10 : null)}
        onClose={() => setWeightOpen(false)}
        onSubmit={(kg) => void onSaveWeight(kg)}
      />
      <ProfileEditSheet
        field={editing}
        units={prefs?.units === "imperial" ? "imperial" : "metric"}
        profile={profile}
        prefs={prefs}
        onClose={() => setEditing(null)}
        onSave={edit.save}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  sections: { gap: layout.section },
  footer: { gap: grid.x2 },
  round: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  pressed: { opacity: 0.7 },
  block: { borderRadius: radii.tile, backgroundColor: tone.card },
  heroBlock: { height: 220, borderRadius: radii.hero },
  chartBlock: { height: 200 },
});
