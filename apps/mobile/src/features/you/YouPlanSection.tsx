import { router } from "expo-router";
import type { LucideIcon } from "lucide-react-native";
import { ChevronRight, Dumbbell, MapPin, UtensilsCrossed } from "lucide-react-native";
import { Text, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import { profileCopy } from "@/content/profile";
import { exercisePhoto } from "@/features/today/exercise-photo";
import { color } from "@/theme/tokens";
import { sx } from "@/theme/sx";
import { useReducedMotion } from "@/ui/motion";
import { ActionRow } from "@/ui/visual/ActionRow";
import { PhotoThumb } from "@/ui/visual/PhotoThumb";
import { PressCard } from "@/ui/visual/PressCard";

import { Chip, line, SectionTitle } from "./you-settings";

const c = profileCopy.you;
const CARD = "flex-row items-center gap-[14px] rounded-md bg-surface-container-low p-4";

type RowProps = {
  readonly icon: LucideIcon;
  readonly title: string;
  readonly chip: string | null;
  readonly onPress: () => void;
};

/** s70 Location-style row: 40 pt icon circle, headline title, grey chip, chevron. */
const PlanSettingRow = ({ icon: Icon, title, chip, onPress }: RowProps) => (
  <PressCard
    accessibilityLabel={chip ? `${title}, ${chip}` : title}
    onPress={onPress}
    style={[sx(CARD), line.hair]}
  >
    <View style={[sx("h-10 w-10 items-center justify-center rounded-full bg-surface-container"), line.hair]}>
      <Icon size={20} color={color.onSurface} />
    </View>
    <Text numberOfLines={1} style={sx("min-w-0 flex-1 font-headline-semi text-headline-sm text-on-surface")}>
      {title}
    </Text>
    {chip ? <Chip label={chip} /> : null}
    <ChevronRight size={22} color={color.outline} />
  </PressCard>
);

/** Lime rebuild offer after a plan-affecting edit (spec §4.17). Opens the existing rebuild flow. */
export const RebuildRow = ({ title, onPress }: { title: string; onPress: () => void }) => {
  const reduced = useReducedMotion();
  return (
    <Animated.View entering={reduced ? undefined : FadeIn.duration(200)} exiting={reduced ? undefined : FadeOut.duration(150)}>
      <ActionRow
        photo={exercisePhoto(title, 0)}
        title={c.rebuildTitle}
        sub={c.rebuildSub}
        pill={c.rebuildPill}
        accessibilityLabel={`${c.rebuildTitle}. ${c.rebuildSub}`}
        onPress={onPress}
      />
    </Animated.View>
  );
};

type Props = {
  /** `Push Day · 2,800 kcal` or `No plan yet`. */
  readonly planText: string;
  /** Workout title for the thumb (keyword match), "" when none. */
  readonly workoutTitle: string;
  readonly locationLabel: string;
  readonly trainingChip: string | null;
  readonly foodChip: string | null;
  readonly onLocation: () => void;
  readonly onTraining: () => void;
  readonly onFood: () => void;
};

/**
 * s70 Plan section: plan row (→ coach), Location row (chip sheet). Training and Food rows keep
 * every onboarding answer editable (AMI-176 behaviour) without adding words above the fold.
 */
export const YouPlanSection = ({ planText, workoutTitle, locationLabel, trainingChip, foodChip, onLocation, onTraining, onFood }: Props) => (
  <View>
    <SectionTitle>{c.plan}</SectionTitle>
    <View style={sx("gap-[10px]")}>
      <PressCard
        accessibilityLabel={`${c.plan}: ${planText}. Open coach`}
        onPress={() => router.push("/(tabs)/coach")}
        style={[sx(CARD), line.hair]}
      >
        <PhotoThumb source={exercisePhoto(workoutTitle, 0)} size={48} shape="tile" accessibilityLabel="Workout photo" />
        <Text numberOfLines={1} style={sx("min-w-0 flex-1 font-headline-semi text-headline-sm text-on-surface")}>
          {planText}
        </Text>
        <ChevronRight size={22} color={color.outline} />
      </PressCard>
      <PlanSettingRow icon={MapPin} title={c.location} chip={locationLabel} onPress={onLocation} />
      <PlanSettingRow icon={Dumbbell} title={c.training} chip={trainingChip} onPress={onTraining} />
      <PlanSettingRow icon={UtensilsCrossed} title={c.food} chip={foodChip} onPress={onFood} />
    </View>
  </View>
);
