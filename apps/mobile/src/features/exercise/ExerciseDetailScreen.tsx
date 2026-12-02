import { router, useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EXERCISE_DETAIL as T } from "@/content/exercise-detail";
import { useTodayStore } from "@/features/today/today-store";
import { useLoadUnit } from "@/features/workout/use-load-units";
import { useWorkoutStore } from "@/features/workout/workout-store";
import { color, font, space, type } from "@/theme/tokens";
import { LimeCta } from "@/ui/LimeCta";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

import type { PlanExercise } from "@/lib/api";

import {
  entryForPlanExercise,
  findCatalogById,
  findCatalogByName,
  heroSource,
  type CatalogEntry,
} from "./catalog";
import { howToSteps, prescription } from "./detail-model";
import { DetailHero } from "./DetailHero";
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

/**
 * s62 Exercise detail v3 (AMI-208): photo hero with name + chips, four-number prescription,
 * anatomy with % legend, tier row, `How to` step rail (cue behind `(i)`), Swap / Start lift
 * (in session) or Add to session (library). Motion: press only (spec §5).
 */
export const ExerciseDetailScreen = () => {
  const { exerciseId, catalogId, libraryId } = useLocalSearchParams<{
    exerciseId?: string;
    catalogId?: string;
    libraryId?: string;
  }>();
  const insets = useSafeAreaInsets();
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
      <View accessibilityLabel={T.loading} style={[styles.root, styles.missing, { paddingTop: insets.top + space.lg }]}>
        <ActivityIndicator color={color.primaryFixed} />
      </View>
    );
  }

  if (!entry) {
    return (
      <View style={[styles.root, styles.missing, { paddingTop: insets.top + space.lg }]}>
        <Text style={styles.missingTitle}>{T.notFound}</Text>
        <LimeCta label={T.back} onPress={() => router.back()} style={styles.missingBtn} />
      </View>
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
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: 112 + insets.bottom }} showsVerticalScrollIndicator={false}>
        <DetailHero source={heroSource(entry)} name={entry.name} chips={chips} />
        <View style={styles.body}>
          <PrescriptionStrip metrics={metrics} />
          <ExerciseAnatomySection muscles={muscles} />
          <ExerciseTierCard strength={strength} />
          <HowToRail steps={steps} cue={inSession?.cue?.trim() || entry.cue.trim()} />
        </View>
      </ScrollView>

      <View style={[styles.dock, { paddingBottom: Math.max(insets.bottom, space.md) }]}>
        <View style={styles.dockFill} />
        {notice ? (
          <Animated.Text
            key={notice}
            entering={reduced ? undefined : FadeIn.duration(200)}
            accessibilityLiveRegion="polite"
            style={styles.notice}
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
      </View>
      {sheet}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.background },
  body: { paddingHorizontal: space.margin, paddingTop: space.lg + space.xs, gap: space.lg + space.xs },
  missing: { alignItems: "center", justifyContent: "center", gap: space.md },
  missingTitle: {
    fontFamily: font.headline,
    fontSize: type.headlineLg.size,
    lineHeight: type.headlineLg.line,
    color: color.onSurface,
  },
  missingBtn: { alignSelf: "stretch", marginHorizontal: space.margin },
  dock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 12,
    paddingHorizontal: space.margin,
    gap: space.sm,
    borderTopWidth: 1,
    borderTopColor: color.surfaceContainerHigh,
  },
  dockFill: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: color.background, opacity: 0.9 },
  notice: {
    textAlign: "center",
    fontFamily: font.bodyMedium,
    fontSize: type.bodySm.size,
    lineHeight: type.bodySm.line,
    color: color.primaryFixed,
  },
});
