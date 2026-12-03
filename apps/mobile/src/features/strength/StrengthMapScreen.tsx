import type { MuscleGroupId, MuscleId } from "@mirra/contracts";
import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";

import { strengthCopy } from "@/content/strength";
import { AnatomyPair, type AnatomyMode } from "@/features/anatomy";
import { useProfileSex } from "@/features/exercise/body-map/use-profile-sex";
import { LogWeightSheet } from "@/features/progress/LogWeightSheet";
import { useWeightStore } from "@/features/progress/weight-store";
import { layout, radii, tone } from "@/theme/r5";
import { Button, EmptyState, Enter, Screen } from "@/ui/kit";

import { MuscleDetailSheet } from "./MuscleDetailSheet";
import { MuscleGrid } from "./MuscleGrid";
import { OverallCard } from "./OverallCard";
import { useStrength } from "./strength-store";
import { StairsIcon, StrengthTopBar, TopBarButton } from "./StrengthTopBar";
import { anatomySex, groupRows, muscleForGroup, overallView, pickMuscle, tierSteps } from "./strength-view";

const openLadder = () => router.push("/strength-ladder");
const startWorkout = () => router.replace("/(tabs)/today");

/**
 * Strength map (spec r5-revamp §8): "How strong am I?". Lime overall hero, the body with
 * tier colours under a Front / Back switch, six muscle tiles (tap = muscle sheet). The one
 * action is `Start workout` in the sticky zone; all tiers are one tap away in the header.
 */
export const StrengthMapScreen = () => {
  const sex = useProfileSex();
  const { height: screenH } = useWindowDimensions();
  const { data, status, refresh } = useStrength();
  const [refreshing, setRefreshing] = useState(false);
  const [openId, setOpenId] = useState<MuscleId | null>(null);
  const [weightOpen, setWeightOpen] = useState(false);
  const logWeight = useWeightStore((s) => s.logWeight);
  const weightSaving = useWeightStore((s) => s.logging);

  const steps = useMemo(() => (data ? tierSteps(data) : {}), [data]);
  const mode = useMemo<AnatomyMode>(() => ({ kind: "tier", steps }), [steps]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  const onPressMuscle = useCallback((ids: readonly MuscleId[]) => setOpenId(pickMuscle(ids, steps)), [steps]);
  const onPressGroup = useCallback((g: MuscleGroupId) => setOpenId(muscleForGroup(g, steps)), [steps]);

  const onSaveWeight = async (kg: number) => {
    if (await logWeight(kg)) {
      setWeightOpen(false);
      void refresh();
    }
  };

  const standing = openId ? data?.muscles.find((m) => m.id === openId)?.standing ?? null : null;

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={data ? onRefresh : undefined}
      header={
        <StrengthTopBar
          title={strengthCopy.headerTitle}
          right={
            <TopBarButton label={strengthCopy.ladderA11y} onPress={openLadder}>
              <StairsIcon />
            </TopBarButton>
          }
        />
      }
      footer={data ? <Button label={strengthCopy.startWorkout} onPress={startWorkout} /> : undefined}
    >
      {!data && status === "error" ? (
        <EmptyState pose="sad" title={strengthCopy.errorTitle} action={{ label: strengthCopy.retry, onPress: () => void refresh() }} />
      ) : !data ? (
        <View accessible accessibilityLabel={strengthCopy.loading} style={styles.sections}>
          <View style={[styles.block, styles.heroBlock]} />
          <View style={[styles.block, styles.figureBlock]} />
        </View>
      ) : (
        <View style={styles.sections}>
          <Enter index={0}>
            <OverallCard view={overallView(data)} onAddWeight={() => setWeightOpen(true)} />
          </Enter>
          <Enter index={1}>
            <AnatomyPair
              layout="toggle"
              sex={anatomySex(sex)}
              mode={mode}
              height={screenH < 700 ? 300 : 380}
              onPressMuscle={onPressMuscle}
            />
          </Enter>
          <Enter index={2}>
            <MuscleGrid rows={groupRows(data)} onPressGroup={onPressGroup} />
          </Enter>
        </View>
      )}
      <MuscleDetailSheet muscleId={openId} standing={standing} onClose={() => setOpenId(null)} />
      <LogWeightSheet
        visible={weightOpen}
        saving={weightSaving}
        initialKg={null}
        onClose={() => setWeightOpen(false)}
        onSubmit={(kg) => void onSaveWeight(kg)}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  sections: { gap: layout.section },
  block: { borderRadius: radii.tile, backgroundColor: tone.card },
  heroBlock: { height: 180, borderRadius: radii.hero },
  figureBlock: { height: 320 },
});
