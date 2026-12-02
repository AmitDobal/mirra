import type { MuscleGroupId, MuscleId } from "@mirra/contracts";
import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { strengthCopy } from "@/content/strength";
import { AnatomyPair, type AnatomyMode } from "@/features/anatomy";
import { useProfileSex } from "@/features/exercise/body-map/use-profile-sex";
import { LogWeightSheet } from "@/features/progress/LogWeightSheet";
import { useWeightStore } from "@/features/progress/weight-store";
import { color, font, space } from "@/theme/tokens";
import { ScreenScroll } from "@/ui/ScreenScroll";

import { MuscleDetailSheet } from "./MuscleDetailSheet";
import { MuscleGrid } from "./MuscleGrid";
import { OverallCard } from "./OverallCard";
import { StrengthSkeleton } from "./StrengthSkeleton";
import { useStrength } from "./strength-store";
import { StairsIcon, StrengthTopBar, TopBarButton } from "./StrengthTopBar";
import { anatomySex, groupRows, muscleForGroup, overallView, pickMuscle, tierSteps } from "./strength-view";

/** s58 figure stage (pt): the body is the hero, larger than S34's 360. */
const FIGURE_HEIGHT = 400;

const openLadder = () => router.push("/strength-ladder");

/** s58 Strength map: overall badge in a ring, Front/Back tier anatomy, 2×3 badge grid; tap → s59 sheet. */
export const StrengthMapScreen = () => {
  const insets = useSafeAreaInsets();
  const sex = useProfileSex();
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
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const onPressMuscle = useCallback(
    (ids: readonly MuscleId[]) => setOpenId(pickMuscle(ids, steps)),
    [steps],
  );
  const onPressGroup = useCallback((g: MuscleGroupId) => setOpenId(muscleForGroup(g, steps)), [steps]);

  const onSaveWeight = async (kg: number) => {
    if (await logWeight(kg)) {
      setWeightOpen(false);
      void refresh();
    }
  };

  const standing = openId ? data?.muscles.find((m) => m.id === openId)?.standing ?? null : null;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StrengthTopBar
        title={strengthCopy.headerTitle}
        right={
          <TopBarButton label={strengthCopy.ladderA11y} onPress={openLadder}>
            <StairsIcon />
          </TopBarButton>
        }
      />
      {!data && status === "error" ? (
        <View style={styles.error}>
          <Text style={styles.errorText}>{strengthCopy.errorTitle}</Text>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={() => void refresh()}>
            <Text style={styles.retry}>{strengthCopy.retry}</Text>
          </Pressable>
        </View>
      ) : !data ? (
        <StrengthSkeleton />
      ) : (
        <ScreenScroll refreshing={refreshing} onRefresh={onRefresh} dockPad={false} insetTop={false} style={styles.scroll}>
          <View style={styles.top}>
            <OverallCard view={overallView(data)} onOpenLadder={openLadder} onAddWeight={() => setWeightOpen(true)} />
          </View>
          <AnatomyPair
            layout="toggle"
            sex={anatomySex(sex)}
            mode={mode}
            height={FIGURE_HEIGHT}
            onPressMuscle={onPressMuscle}
            style={styles.anatomy}
          />
          <View style={styles.grid}>
            <MuscleGrid rows={groupRows(data)} onPressGroup={onPressGroup} />
          </View>
        </ScreenScroll>
      )}
      <MuscleDetailSheet muscleId={openId} standing={standing} onClose={() => setOpenId(null)} />
      <LogWeightSheet
        visible={weightOpen}
        saving={weightSaving}
        initialKg={null}
        onClose={() => setWeightOpen(false)}
        onSubmit={(kg) => void onSaveWeight(kg)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.background },
  scroll: { backgroundColor: color.background },
  top: { marginTop: -space.lg + space.sm },
  anatomy: { marginTop: space.md },
  grid: { marginTop: space.md },
  error: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.sm, paddingHorizontal: space.margin },
  errorText: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.onSurfaceVariant },
  retry: { fontFamily: font.bodySemi, fontSize: 14, lineHeight: 20, color: color.primaryFixed },
});
