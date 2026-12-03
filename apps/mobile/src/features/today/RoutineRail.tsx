import { router } from "expo-router";
import { memo } from "react";
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";

import type { PlanExercise } from "@/lib/api";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Button, Txt } from "@/ui/kit";

import { loadText, railCardWidth, setsLine } from "./today-model";

export const EXERCISE_TAB = "/(tabs)/exercise";

const MAX_CARDS = 8;

type Props = {
  readonly exercises: readonly PlanExercise[];
  /** Long-press a card to edit / remove (existing routine edit sheet). */
  readonly onLongPressExercise?: (exercise: PlanExercise) => void;
};

type CardProps = {
  readonly exercise: PlanExercise;
  readonly order: number;
  readonly width: number;
  readonly onLongPress?: (exercise: PlanExercise) => void;
};

const open = () => router.push(EXERCISE_TAB);

const RoutineCard = memo(({ exercise, order, width, onLongPress }: CardProps) => {
  const load = loadText(exercise.targetLoadKg);
  const line = setsLine(exercise.targetSets, exercise.targetReps);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${order}. ${exercise.name}, ${line}${load ? `, ${load}` : ""}`}
      accessibilityHint="Opens the Exercise tab. Hold to edit"
      onPress={open}
      onLongPress={onLongPress ? () => onLongPress(exercise) : undefined}
      style={({ pressed }) => [styles.card, { width }, pressed ? styles.pressed : null]}
    >
      <View style={styles.order}>
        <Txt role="buttonSm" ink="strong">
          {order}
        </Txt>
      </View>
      <Txt role="subhead" ink="strong" numberOfLines={2} style={styles.name}>
        {exercise.name}
      </Txt>
      <Txt role="bodySm" ink="muted" numberOfLines={1}>
        {line}
      </Txt>
      {load ? (
        <Txt role="bodySm" color={tone.accent} numberOfLines={1}>
          {load}
        </Txt>
      ) : null}
    </Pressable>
  );
});
RoutineCard.displayName = "RoutineCard";

/**
 * Today's lifts as a rail (spec r5-revamp §8 Today, audit T-05 / A-08): number, name, one
 * plain line. No photos, no `3×8–12`. Two cards and 40% of the third are visible (L-7).
 */
export const RoutineRail = memo(({ exercises, onLongPressExercise }: Props) => {
  const { width } = useWindowDimensions();
  if (exercises.length === 0) return null;
  const cardW = railCardWidth(width, layout.margin, layout.gutter);
  return (
    <View style={styles.root}>
      <View style={styles.head}>
        <Txt role="heading" header style={styles.flex}>
          Today&apos;s lifts
        </Txt>
        <Button variant="ghost" size="md" inline label="See all" accessibilityLabel="Open Exercise tab" onPress={open} />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.bleed}
        contentContainerStyle={styles.rail}
      >
        {exercises.slice(0, MAX_CARDS).map((e, i) => (
          <RoutineCard key={e.id} exercise={e} order={i + 1} width={cardW} onLongPress={onLongPressExercise} />
        ))}
      </ScrollView>
    </View>
  );
});
RoutineRail.displayName = "RoutineRail";

const styles = StyleSheet.create({
  root: { gap: grid.x2 },
  head: { flexDirection: "row", alignItems: "center", minHeight: layout.tapMin },
  flex: { flex: 1 },
  // The rail runs to the screen edge so the cut card reads as "more".
  bleed: { marginHorizontal: -layout.margin },
  rail: { gap: layout.gutter, paddingHorizontal: layout.margin },
  card: {
    minHeight: 148,
    gap: grid.x1,
    borderRadius: radii.tile,
    padding: grid.x4,
    backgroundColor: tone.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: tone.hairline,
  },
  pressed: { backgroundColor: tone.cardRaised },
  order: {
    width: grid.x8,
    height: grid.x8,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
    marginBottom: grid.x2,
  },
  name: { minHeight: 44 },
});
