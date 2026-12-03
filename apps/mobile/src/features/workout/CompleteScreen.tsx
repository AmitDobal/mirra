import { router } from "expo-router";
import { CalendarDays, Check, Moon } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated from "react-native-reanimated";

import { COMPLETE } from "@/content/workout-copy";
import { SaveSessionButton } from "@/features/templates/SaveSessionButton";
import { useTodayStore } from "@/features/today/today-store";
import { haptics } from "@/lib/haptics";
import { grid, layout, radii, text, tone } from "@/theme/r5";
import { Button, Card, Enter, Screen, ScreenHeader, Tag, Txt, Volt, cardInk } from "@/ui/kit";
import { useCheckPop } from "@/ui/motion";
import { CountUpText } from "@/ui/visual";

import { doneTitle, movesDone, nextSessionChip, recoveryHours, volumeText } from "./complete-model";
import { RpeScale } from "./RpeScale";
import { TierUpList } from "./TierUpList";
import { useLoadUnit } from "./use-load-units";
import { useWorkoutStore } from "./workout-store";
import { sessionVolumeKg } from "./workout-volume";

const ink = cardInk("lime");

/** One number of the result hero: counts up once, unit under it. */
const Stat = ({ label, value, format }: { label: string; value: number; format?: (n: number) => string }) => (
  <View style={styles.stat} accessible accessibilityLabel={`${format ? format(value) : value} ${label}`}>
    <CountUpText value={value} format={format} numberOfLines={1} style={[text.metric, styles.number]} />
    <Txt role="label" color={ink.muted} numberOfLines={1}>
      {label}
    </Txt>
  </View>
);

/**
 * Workout complete (r5, spec §8): one job, "I did it". Volt celebrates on arrive, the lime
 * result card counts the three numbers up, tier-ups slide in after, effort is one tap, and
 * `Done` sits in the sticky zone (audit W-03: it used to float mid-screen).
 */
export const CompleteScreen = () => {
  const workoutTitle = useWorkoutStore((s) => s.workoutTitle);
  const rpe = useWorkoutStore((s) => s.rpe);
  const durationMin = useWorkoutStore((s) => s.durationMin);
  const setRpe = useWorkoutStore((s) => s.setRpe);
  const tierChanges = useWorkoutStore((s) => s.tierChanges);
  const logged = useWorkoutStore((s) => s.logged);
  const unit = useLoadUnit();
  const buzzed = useRef(false);
  const weekDays = useTodayStore((s) => s.weekDays);
  const dayIndex = useTodayStore((s) => s.dayIndex);
  const { height } = useWindowDimensions();
  // Check pop once on arrival (false → true after mount); it carries the success haptic.
  const [arrived, setArrived] = useState(false);
  useEffect(() => setArrived(true), []);
  const pop = useCheckPop(arrived);

  const minutes = durationMin || Math.max(1, Math.round(useWorkoutStore.getState().elapsedSec() / 60));
  const next = nextSessionChip(weekDays, dayIndex);
  const formatVolume = useCallback((kg: number) => volumeText(kg, unit), [unit]);

  // One success haptic when a tier moved (the check pop already buzzed on arrival).
  useEffect(() => {
    if (buzzed.current || tierChanges.length === 0) return;
    buzzed.current = true;
    haptics.success();
  }, [tierChanges]);

  // Leave at once (modal slides down); the RPE save + reset finish in the background.
  const handleDone = useCallback(() => {
    useWorkoutStore.getState().close();
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/today");
  }, []);

  return (
    <Screen
      header={<ScreenHeader variant="modal" onBack={handleDone} />}
      footer={
        <>
          <Button label={COMPLETE.done} onPress={handleDone} />
          <SaveSessionButton />
        </>
      }
    >
      <View style={styles.stack}>
        <Enter index={0} style={styles.volt}>
          <Volt pose="celebrate" size={height < 700 ? 112 : 160} />
        </Enter>

        <Enter index={1}>
          <Card tone="lime" size="hero">
            <View style={styles.heroTop}>
              <Animated.View style={[styles.check, pop]}>
                <Check size={18} color={tone.accent} strokeWidth={3} />
              </Animated.View>
              <Txt role="title" header color={ink.strong} numberOfLines={2} fit style={styles.flex}>
                {doneTitle(workoutTitle)}
              </Txt>
            </View>
            <View style={styles.stats}>
              <Stat label="MIN" value={minutes} />
              <Stat label={unit.toUpperCase()} value={sessionVolumeKg(logged)} format={formatVolume} />
              <Stat label={COMPLETE.moves} value={movesDone(logged)} />
            </View>
          </Card>
        </Enter>

        {tierChanges.length ? (
          <Enter index={2}>
            <TierUpList changes={tierChanges} />
          </Enter>
        ) : null}

        <Enter index={3}>
          <RpeScale rpe={rpe} onPick={setRpe} />
        </Enter>

        <Enter index={4} style={styles.tags}>
          <Tag tone="neutral" icon={<Moon size={14} color={tone.accent2} />} label={COMPLETE.recovery(recoveryHours(rpe))} />
          {next ? <Tag tone="neutral" icon={<CalendarDays size={14} color={tone.accent} />} label={next} /> : null}
        </Enter>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  stack: { gap: layout.gutter },
  flex: { minWidth: 0, flex: 1 },
  volt: { alignItems: "center" },
  heroTop: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  check: {
    width: grid.x8,
    height: grid.x8,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.onAccent,
  },
  stats: { flexDirection: "row", gap: grid.x3, marginTop: grid.x5 },
  stat: { minWidth: 0, flex: 1, gap: 2 },
  number: { color: tone.onAccent, fontVariant: ["tabular-nums"] },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: grid.x2 },
});
