import { router, useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { EXERCISE_DETAIL as T } from "@/content/exercise-detail";
import { useTodayStore } from "@/features/today/today-store";
import { useLoadUnit } from "@/features/workout/use-load-units";
import { useWorkoutStore } from "@/features/workout/workout-store";
import { layout, text, tone } from "@/theme/r5";
import { Button, EmptyState, Enter, Screen, ScreenHeader, Volt } from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

import type { PlanExercise } from "@/lib/api";

import {
  entryForPlanExercise,
  findCatalogById,
  findCatalogByName,
  type CatalogEntry,
} from "./catalog";
import { howToSteps, prescription } from "./detail-model";
import { DetailHero } from "./DetailHero";
import { heroSlot } from "./hero-art";
import { DetailDock, HowToRail, PrescriptionStrip } from "./DetailParts";
import { ExerciseAnatomySection } from "./ExerciseAnatomySection";
import { ExerciseTierCard } from "./ExerciseTierCard";
import { primaryMuscleLabel } from "./exercise-muscles";
import { useExerciseDetail } from "./use-exercise-detail";
import { useExerciseSheet } from "./use-exercise-sheet";
import { useLibraryEntry } from "./use-library-entry";
import { useNotice } from "./use-notice";

const norm = (s: string) => s.trim().toLowerCase();

/** Plan row is this lift: same canonical id, same seeded catalog entry, or same name. */
const sameLift = (e: PlanExercise, entry: CatalogEntry): boolean =>
  (entry.canonicalId != null && e.canonicalId === entry.canonicalId) ||
  findCatalogByName(e.name)?.id === entry.id ||
  norm(e.name) === norm(entry.name);

const goBack = () => router.back();

/**
 * Exercise detail (r5, spec §8): one job, how do I do this lift? Header with back, the lift
 * name and tags, demo photo in a dark frame, the numbers, anatomy, tier, `How to` rail.
 * The one action sits in the sticky zone: Add to session, or Start lift (+ Swap) in session.
 */
export const ExerciseDetailScreen = () => {
  const { exerciseId, catalogId, libraryId } = useLocalSearchParams<{
    exerciseId?: string;
    catalogId?: string;
    libraryId?: string;
  }>();
  const workout = useTodayStore((s) => s.workout);
  const openExercise = useWorkoutStore((s) => s.openExercise);
  const { notice, show } = useNotice();
  const { openSwap, addEntry, sheet } = useExerciseSheet(workout, show);
  const profileUnit = useLoadUnit();
  const lib = useLibraryEntry(libraryId);
  const reduced = useReducedMotion();

  const exercises = workout?.exercises ?? [];
  const fromId = exerciseId ? exercises.find((e) => e.id === exerciseId) : undefined;
  const entry = fromId
    ? entryForPlanExercise(fromId)
    : catalogId
      ? findCatalogById(catalogId)
      : lib.status === "ready"
        ? lib.entry
        : undefined;
  const inSession = fromId ?? (entry ? exercises.find((e) => sameLift(e, entry)) : undefined);
  const { muscles, strength } = useExerciseDetail(inSession, entry);
  const steps = useMemo(() => (entry ? howToSteps(entry.steps) : []), [entry]);

  if (!entry && lib.status === "loading") {
    return (
      <Screen header={<ScreenHeader onBack={goBack} />} scroll={false}>
        <View accessible accessibilityLabel={T.loading} style={styles.center}>
          <Volt pose="think" size={120} />
        </View>
      </Screen>
    );
  }

  if (!entry) {
    return (
      <Screen header={<ScreenHeader onBack={goBack} />} scroll={false}>
        <EmptyState pose="sad" title={T.notFound} action={{ label: T.back, onPress: goBack }} />
      </Screen>
    );
  }

  const handleStartLift = () => {
    if (!inSession) return;
    void openExercise(workout, inSession.id).then(() => router.push("/workout/live"));
  };

  const ready = strength.status === "ready" ? strength.data : null;
  const unit = ready ? (ready.units === "imperial" ? "lb" : "kg") : profileUnit;
  const isCustom = entry.level === "Custom";
  const muscleChip = primaryMuscleLabel(muscles.focus) ?? (isCustom ? null : entry.muscle);
  const chips = [...(muscleChip ? [muscleChip] : []), ...(isCustom ? [] : [entry.equipment, entry.level])];
  const metrics = prescription({
    sets: inSession?.targetSets ?? entry.sets,
    reps: inSession?.targetReps ?? entry.reps,
    targetKg: inSession?.targetLoadKg,
    bestKg: ready?.bestSet?.weightKg,
    restSec: inSession?.restSec ?? entry.restSec,
    unit,
    bodyweight: entry.equipment === "Bodyweight",
  });

  return (
    <Screen
      header={<ScreenHeader onBack={goBack} />}
      footer={
        <>
          {notice ? (
            <Animated.Text
              key={notice}
              entering={reduced ? undefined : FadeIn.duration(DUR.quick)}
              accessibilityLiveRegion="polite"
              style={[text.bodySm, styles.notice]}
            >
              {notice}
            </Animated.Text>
          ) : null}
          <DetailDock
            inSession={inSession != null}
            onSwap={() => inSession && openSwap(inSession)}
            onStart={handleStartLift}
            onAdd={() => void addEntry(entry)}
          />
        </>
      }
    >
      <View style={styles.body}>
        <Enter index={0}>
          <DetailHero pose={heroSlot(entry)} name={entry.name} chips={chips} />
        </Enter>
        <Enter index={1}>
          <PrescriptionStrip metrics={metrics} />
        </Enter>
        <Enter index={2} style={styles.body}>
          <ExerciseAnatomySection muscles={muscles} />
          <ExerciseTierCard strength={strength} />
          <HowToRail steps={steps} cue={inSession?.cue?.trim() || entry.cue.trim()} />
        </Enter>
      </View>
      {sheet}
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { gap: layout.section },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  notice: { textAlign: "center", color: tone.accent },
});
