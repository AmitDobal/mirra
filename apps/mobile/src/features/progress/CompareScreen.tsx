import { router } from "expo-router";
import { Calendar, ChevronLeft, Flame, Scale, Share as ShareIcon, type LucideIcon } from "lucide-react-native";
import { useEffect } from "react";
import { Alert, Share, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { COMPARE, PROGRESS } from "@/content/progress";
import { useLoadUnit } from "@/features/workout/use-load-units";
import { sx } from "@/theme/sx";
import { color, space } from "@/theme/tokens";
import { LimeCta } from "@/ui/LimeCta";
import { PressCard } from "@/ui/visual/PressCard";

import { pickComparePair } from "./compare-pair";
import { useMirrorBaseline } from "./mirror-baseline";
import { PhotoSplit } from "./PhotoSplit";
import { chipDate, compareFacts, signedNumber } from "./progress-model";
import { useProgressStore } from "./progress-store";
import { useAddPhoto } from "./use-add-photo";
import { useSessionsBetween } from "./use-sessions-between";
import { useWeightStore } from "./weight-store";

const RoundButton = ({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) => (
  <PressCard
    accessibilityLabel={label}
    onPress={onPress}
    style={sx("h-10 w-10 items-center justify-center rounded-full bg-surface-container-high")}
  >
    <Icon size={20} color={color.onSurface} />
  </PressCard>
);

const Fact = ({ icon: Icon, text, crimson }: { icon: LucideIcon; text: string; crimson?: boolean }) => (
  <View style={sx("h-10 flex-row items-center gap-1.5 rounded-full border border-surface-container-high bg-surface-container-high px-[14px]")}>
    <Icon size={14} color={crimson ? color.streakFire : color.onSurfaceVariant} fill={crimson ? color.streakFire : "none"} />
    <Text style={sx("font-label text-label-lg text-on-surface")}>{text}</Text>
  </View>
);

const goBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/progress");
};

/** S56 Compare v3 (AMI-206): full-bleed drag split, up to three fact chips, one `Share`. */
export const CompareScreen = () => {
  const insets = useSafeAreaInsets();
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
    <View style={[sx("flex-1 bg-surface px-5"), { paddingTop: insets.top, paddingBottom: insets.bottom + space.sm }]}>
      <View style={sx("h-14 flex-row items-center justify-between")}>
        <RoundButton icon={ChevronLeft} label={COMPARE.back} onPress={goBack} />
        <Text accessibilityRole="header" style={sx("font-label text-label-lg text-on-surface")}>
          {COMPARE.title}
        </Text>
        {both ? <RoundButton icon={ShareIcon} label={COMPARE.share} onPress={() => void handleShare()} /> : <View style={sx("w-10")} />}
      </View>

      {both ? (
        <>
          <View style={sx("mt-space-sm flex-1")}>
            <PhotoSplit
              look="full"
              left={{ uri: both.baseline.uri, chip: fromChip, label: both.baseline.label }}
              right={{ uri: both.current.uri, chip: toChip, label: both.current.label }}
            />
          </View>
          <View style={sx("my-space-lg flex-row flex-wrap items-center justify-center gap-space-sm")}>
            {facts.days !== null ? (
              <Fact icon={Calendar} text={facts.days === 0 ? COMPARE.sameDay : COMPARE.days(facts.days)} />
            ) : null}
            {facts.weightDeltaKg !== null ? (
              <Fact icon={Scale} text={`${signedNumber(facts.weightDeltaKg, unit)} ${unit}`} />
            ) : null}
            {sessions !== null ? <Fact icon={Flame} text={COMPARE.sessions(sessions)} crimson /> : null}
          </View>
          <LimeCta
            label={COMPARE.share}
            onPress={() => void handleShare()}
            icon={<ShareIcon size={20} color={color.onPrimaryFixed} />}
            style={sx("h-14")}
          />
        </>
      ) : (
        <View style={sx("flex-1 items-center justify-center gap-space-md")}>
          <Text style={sx("font-body-medium text-body-lg text-on-surface-variant")}>{COMPARE.needTwo}</Text>
          <LimeCta label={PROGRESS.addPhoto} onPress={() => void add()} style={sx("self-stretch")} />
        </View>
      )}
    </View>
  );
};
