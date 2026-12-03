import { router } from "expo-router";
import { ArrowUpDown, Check, ChevronsRight, Flag, Pause, Play } from "lucide-react-native";
import { useCallback, useEffect } from "react";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { LIVE } from "@/content/workout-copy";
import { grid, layout, tone } from "@/theme/r5";
import { Button, ProgressFill, Screen, ScreenHeader, Txt, buttonInk } from "@/ui/kit";

import { ActionIcon, RoundButton, SessionClock } from "./HudParts";
import { liveProgress } from "./live-model";
import { LiveCoach } from "./LiveCoach";
import { formatLoad, fromDisplayLoad, loadLabel, loadStepKg, toDisplayLoad } from "./load-units";
import { startRest } from "./rest-timer-model";
import { SetChips } from "./SetChips";
import { SetStepper } from "./SetStepper";
import { useKeyboardOpen } from "./use-keyboard-open";
import { useExerciseLoadMeta, useLoadUnit } from "./use-load-units";
import { useOpenTiming } from "./use-open-timing";
import { usePopOnChange } from "./use-pop-on-change";
import { useWorkoutStore } from "./workout-store";

const REPS_STEP = 1;
const DEFAULT_REST_SEC = 90;

const handleClose = () => router.back();
const handleFinish = () => void useWorkoutStore.getState().finish();

/**
 * Live workout (r5, spec §8): one job, log this set. Header (close, exercise n / N, pause)
 * with a bar that moves on every logged set → lift name → Volt and the set that is due, or
 * the rest ring → set circles → steppers → the one lime button in the sticky zone.
 * The clock and the rest timer tick inside their own components (no HUD-wide re-render).
 */
export const LiveWorkoutScreen = () => {
  const exercises = useWorkoutStore((s) => s.exercises);
  const exerciseIndex = useWorkoutStore((s) => s.exerciseIndex);
  const setIndex = useWorkoutStore((s) => s.setIndex);
  const sets = useWorkoutStore((s) => s.sets);
  const paused = useWorkoutStore((s) => s.paused);
  const finished = useWorkoutStore((s) => s.finished);
  const draft = useWorkoutStore((s) => s.draft);
  const editingSet = useWorkoutStore((s) => s.editingSet);
  const logged = useWorkoutStore((s) => s.logged);
  const logSet = useWorkoutStore((s) => s.logSet);
  const adjustDraft = useWorkoutStore((s) => s.adjustDraft);
  const setDraftValue = useWorkoutStore((s) => s.setDraftValue);
  const selectSet = useWorkoutStore((s) => s.selectSet);
  const togglePause = useWorkoutStore((s) => s.togglePause);
  const skipExercise = useWorkoutStore((s) => s.skipExercise);
  const swapExercise = useWorkoutStore((s) => s.swapExercise);
  const setRest = useWorkoutStore((s) => s.setRest);

  useOpenTiming();
  const ex = exercises[exerciseIndex];
  const restSec = ex?.restSec ?? DEFAULT_REST_SEC;
  const keyboardOpen = useKeyboardOpen();
  const ctaPop = usePopOnChange(logged);

  // `finish()` stamps `finished` synchronously: leave for the complete screen now; the
  // complete (tier changes) lands there when the network returns.
  useEffect(() => {
    if (!finished) return;
    void useWorkoutStore.getState().finish();
    router.replace("/workout/complete");
  }, [finished]);

  const unit = useLoadUnit();
  // Bodyweight lifts log added load ("+ kg added"); dumbbell lifts log one dumbbell ("KG PER HAND").
  const loadMeta = useExerciseLoadMeta(ex);

  const handleLog = useCallback(() => {
    Keyboard.dismiss();
    const correcting = editingSet !== null;
    void logSet();
    // A new set starts this exercise's rest; correcting an earlier set does not.
    if (!correcting) setRest(() => startRest(Date.now(), restSec));
  }, [editingSet, logSet, setRest, restSec]);

  const formatChipLoad = useCallback((kg: number) => formatLoad(kg, unit), [unit]);
  const stepLoad = useCallback((dir: 1 | -1) => adjustDraft("weightKg", dir * loadStepKg(unit)), [adjustDraft, unit]);
  const commitLoad = useCallback((v: number) => setDraftValue("weightKg", fromDisplayLoad(v, unit)), [setDraftValue, unit]);
  const stepReps = useCallback((dir: 1 | -1) => adjustDraft("reps", dir * REPS_STEP), [adjustDraft]);
  const commitReps = useCallback((v: number) => setDraftValue("reps", v), [setDraftValue]);

  const logLabel = paused ? LIVE.resume : editingSet !== null ? LIVE.updateSet(editingSet) : LIVE.logSet(setIndex);
  const total = Math.max(1, exercises.length);
  const progress = liveProgress({
    exerciseIndex,
    exerciseCount: exercises.length,
    setsDone: sets.filter((s) => s.done).length,
    setsTotal: sets.length,
  });

  return (
    <Screen
      scroll={false}
      header={
        <View style={styles.header}>
          <ScreenHeader
            variant="modal"
            title={`${Math.min(exerciseIndex + 1, total)} / ${total}`}
            onBack={handleClose}
            trailing={
              <RoundButton label={paused ? "Resume" : "Pause"} onPress={togglePause}>
                {paused ? <Play size={18} color={tone.text} fill={tone.text} /> : <Pause size={18} color={tone.text} fill={tone.text} />}
              </RoundButton>
            }
          />
          <ProgressFill
            value={progress}
            target={1}
            height={6}
            accessibilityLabel={`Exercise ${Math.min(exerciseIndex + 1, total)} of ${total}`}
          />
        </View>
      }
      footer={
        <>
          <Button
            label={logLabel}
            onPress={paused ? togglePause : handleLog}
            iconLeading
            icon={
              paused ? (
                <Play size={18} color={buttonInk("primary")} fill={buttonInk("primary")} />
              ) : (
                <Animated.View style={ctaPop}>
                  <Check size={20} color={buttonInk("primary")} strokeWidth={3} />
                </Animated.View>
              )
            }
          />
          <View style={styles.actions}>
            <ActionIcon
              Icon={ArrowUpDown}
              label={LIVE.swap}
              accessibilityLabel="Swap exercise"
              onPress={swapExercise}
              disabled={exercises.length < 2}
            />
            <ActionIcon Icon={ChevronsRight} label={LIVE.skip} accessibilityLabel="Skip exercise" onPress={skipExercise} />
            <ActionIcon Icon={Flag} label={LIVE.finish} accessibilityLabel="Finish workout" onPress={handleFinish} />
          </View>
        </>
      }
    >
      {/* Tap outside a field = dismiss the keyboard. Not a control, so hidden from VoiceOver. */}
      <Pressable accessible={false} onPress={Keyboard.dismiss} style={styles.body}>
        <View style={styles.title}>
          <Txt role="title" header numberOfLines={2} fit>
            {ex?.name ?? "Workout"}
          </Txt>
          <SessionClock />
        </View>

        {/* Keyboard up: Volt and the ring step aside so the steppers and Log set stay visible. */}
        <View style={styles.coach}>
          {keyboardOpen ? null : (
            <LiveCoach restSec={restSec} setNumber={editingSet ?? setIndex} targetReps={ex?.targetReps} />
          )}
        </View>

        <View style={styles.inputs}>
          <SetChips
            formatLoad={formatChipLoad}
            sets={sets}
            setIndex={setIndex}
            editingSet={editingSet}
            targetReps={ex?.targetReps ?? ""}
            onSelect={selectSet}
          />
          <View style={styles.steppers}>
            <SetStepper
              label={loadLabel(unit, loadMeta?.scoring, loadMeta?.perHand)}
              unit={unit === "kg" ? "kilograms" : "pounds"}
              value={toDisplayLoad(draft.weightKg, unit)}
              onStep={stepLoad}
              onCommit={commitLoad}
              disabled={paused}
            />
            <SetStepper
              label={LIVE.reps}
              unit="reps"
              value={draft.reps}
              onStep={stepReps}
              onCommit={commitReps}
              disabled={paused}
            />
          </View>
        </View>
      </Pressable>
    </Screen>
  );
};

const styles = StyleSheet.create({
  header: { gap: grid.x3 },
  body: { flex: 1 },
  title: { gap: grid.x1, paddingTop: grid.x2 },
  coach: { minHeight: 0, flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: grid.x3 },
  inputs: { gap: layout.gutter },
  steppers: { flexDirection: "row", gap: layout.gutter },
  actions: { flexDirection: "row" },
});
