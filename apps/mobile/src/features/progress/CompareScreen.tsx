import { router } from "expo-router";
import { Share as ShareIcon } from "lucide-react-native";
import { useEffect } from "react";
import { Alert, Share, StyleSheet, View } from "react-native";

import { COMPARE, PROGRESS } from "@/content/progress";
import { useLoadUnit } from "@/features/workout/use-load-units";
import { grid, layout } from "@/theme/r5";
import { Button, EmptyState, Enter, Screen, ScreenHeader, Tag, buttonInk } from "@/ui/kit";

import { pickComparePair } from "./compare-pair";
import { useMirrorBaseline } from "./mirror-baseline";
import { PhotoSplit } from "./PhotoSplit";
import { chipDate, compareFacts, signedNumber } from "./progress-model";
import { useProgressStore } from "./progress-store";
import { useAddPhoto } from "./use-add-photo";
import { useSessionsBetween } from "./use-sessions-between";
import { useWeightStore } from "./weight-store";

const goBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/progress");
};

/**
 * Compare (spec r5-revamp §8): "Before vs now". The drag split fills the body, up to three
 * facts sit under it, and the one action is in the sticky zone: `Share` with a pair,
 * `Add a photo` without one (audit P-02: the button used to float mid-screen).
 */
export const CompareScreen = () => {
  const photos = useProgressStore((s) => s.photos);
  const hydratePhotos = useProgressStore((s) => s.hydrate);
  const entries = useWeightStore((s) => s.entries);
  const unit = useLoadUnit();
  const mirror = useMirrorBaseline();
  const add = useAddPhoto();
  const { baseline, current } = pickComparePair(photos, mirror);
  const facts = compareFacts(baseline, current, entries);
  const sessions = useSessionsBetween(facts.range);

  useEffect(() => {
    void hydratePhotos();
    void useWeightStore.getState().hydrate();
  }, [hydratePhotos]);

  const both = baseline && current ? { baseline, current } : null;
  const fromChip = chipDate(baseline?.takenAt ?? null, PROGRESS.start);
  const toChip = chipDate(current?.takenAt ?? null, PROGRESS.start);

  const handleShare = async () => {
    try {
      await Share.share({ message: COMPARE.shareMessage(fromChip, toChip) });
    } catch {
      Alert.alert(COMPARE.share, COMPARE.shareFailed);
    }
  };

  return (
    <Screen
      scroll={false}
      header={<ScreenHeader title={COMPARE.title} onBack={goBack} backLabel={COMPARE.back} />}
      footer={
        both ? (
          <Button
            label={COMPARE.share}
            icon={<ShareIcon size={18} color={buttonInk("primary")} />}
            iconLeading
            onPress={() => void handleShare()}
          />
        ) : (
          <Button label={PROGRESS.addPhoto} onPress={() => void add()} />
        )
      }
    >
      {both ? (
        <Enter style={styles.body}>
          <PhotoSplit
            left={{ uri: both.baseline.uri, chip: fromChip, label: both.baseline.label }}
            right={{ uri: both.current.uri, chip: toChip, label: both.current.label }}
          />
          <View style={styles.facts}>
            {facts.days !== null ? <Tag label={facts.days === 0 ? COMPARE.sameDay : COMPARE.days(facts.days)} /> : null}
            {facts.weightDeltaKg !== null ? (
              <Tag tone="lilac" label={`${signedNumber(facts.weightDeltaKg, unit)} ${unit}`} />
            ) : null}
            {sessions !== null ? <Tag label={COMPARE.sessions(sessions)} /> : null}
          </View>
        </Enter>
      ) : (
        <EmptyState pose="think" title={COMPARE.needTwo} hint="One from the start, one from now" />
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { flex: 1, gap: layout.gutter },
  facts: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: grid.x2 },
});
