import { router } from "expo-router";
import type { LucideIcon } from "lucide-react-native";
import { ChevronRight, Dumbbell, MapPin, RefreshCw, UtensilsCrossed } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import { profileCopy } from "@/content/profile";
import { exercisePhoto } from "@/features/today/exercise-photo";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Button, Card, ListRow, Tag, Txt } from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";
import { PhotoThumb } from "@/ui/visual/PhotoThumb";

import { SectionTitle } from "./you-settings";

const c = profileCopy.you;

const Glyph = ({ icon: Icon }: { readonly icon: LucideIcon }) => (
  <View style={styles.glyph}>
    <Icon size={20} color={tone.text} />
  </View>
);

type RowProps = { readonly icon: LucideIcon; readonly title: string; readonly chip: string | null; readonly onPress: () => void };

/** Plan setting row: icon, title, value tag, chevron. One 64 pt row height for the whole list. */
const PlanSettingRow = ({ icon, title, chip, onPress }: RowProps) => (
  <ListRow
    leading={<Glyph icon={icon} />}
    title={title}
    accessibilityLabel={chip ? `${title}, ${chip}` : title}
    trailing={
      <View style={styles.trailing}>
        {chip ? <Tag label={chip} /> : null}
        <ChevronRight size={20} color={tone.textMuted} />
      </View>
    }
    onPress={onPress}
  />
);

/** Rebuild offer after a plan-affecting edit. Opens the existing rebuild flow (Pro gate inside it). */
export const RebuildRow = ({ onPress }: { title: string; onPress: () => void }) => {
  const reduced = useReducedMotion();
  return (
    <Animated.View entering={reduced ? undefined : FadeIn.duration(DUR.enter)} exiting={reduced ? undefined : FadeOut.duration(DUR.quick)}>
      <Card tone="raised">
        <View style={styles.rebuild}>
          <Glyph icon={RefreshCw} />
          <View accessible accessibilityRole="text" accessibilityLabel={`${c.rebuildTitle}. ${c.rebuildSub}`} style={styles.copy}>
            <Txt role="subhead" numberOfLines={1}>
              {c.rebuildTitle}
            </Txt>
            <Txt role="bodySm" ink="muted" numberOfLines={1}>
              {c.rebuildSub}
            </Txt>
          </View>
          <Button size="md" inline label={c.rebuildPill} onPress={onPress} />
        </View>
      </Card>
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
 * Plan section: plan row (→ coach), then Location, Training and Food. Every onboarding
 * answer stays editable from these three rows.
 */
export const YouPlanSection = ({ planText, workoutTitle, locationLabel, trainingChip, foodChip, onLocation, onTraining, onFood }: Props) => (
  <View>
    <SectionTitle>{c.plan}</SectionTitle>
    <View style={styles.list}>
      <ListRow
        leading={<PhotoThumb source={exercisePhoto(workoutTitle, 0)} size={layout.control} shape="tile" accessibilityLabel="Workout photo" />}
        title={planText}
        accessibilityLabel={`${c.plan}: ${planText}. Open coach`}
        onPress={() => router.push("/(tabs)/coach")}
      />
      <PlanSettingRow icon={MapPin} title={c.location} chip={locationLabel} onPress={onLocation} />
      <PlanSettingRow icon={Dumbbell} title={c.training} chip={trainingChip} onPress={onTraining} />
      <PlanSettingRow icon={UtensilsCrossed} title={c.food} chip={foodChip} onPress={onFood} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  list: { gap: grid.x2 },
  trailing: { flexDirection: "row", alignItems: "center", gap: grid.x2 },
  glyph: {
    width: layout.control,
    height: layout.control,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  rebuild: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  copy: { minWidth: 0, flex: 1, gap: 2 },
});
