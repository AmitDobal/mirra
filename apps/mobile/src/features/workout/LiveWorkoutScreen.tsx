import { router } from "expo-router";
import { ArrowUpDown, Check, ChevronsRight, Clock3, Flag, Flame, Pause, Play, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
  useWindowDimensions,
} from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LIVE } from "@/content/workout-copy";
import { exercisePhoto } from "@/features/today/exercise-photo";
import { color, space } from "@/theme/tokens";
import { sx } from "@/theme/sx";
import { LimeCta } from "@/ui/LimeCta";
import { ScreenFixed } from "@/ui/ScreenScroll";
import { PhotoThumb } from "@/ui/visual";

import { ActionIcon, ExerciseSegments, formatClock, HudChip, RoundButton } from "./HudParts";
import { formatLoad, fromDisplayLoad, loadLabel, loadStepKg, toDisplayLoad } from "./load-units";
import { RestRing, RING_PT } from "./RestRing";
import { SetChips } from "./SetChips";
import { SetStepper } from "./SetStepper";
import { useExerciseLoadMeta, useLoadUnit } from "./use-load-units";
import { useKeyboardOpen } from "./use-keyboard-open";
import { useOpenTiming } from "./use-open-timing";
import { usePopOnChange } from "./use-pop-on-change";
import { useRestTimer } from "./use-rest-timer";
import { useWorkoutStore } from "./workout-store";

const REPS_STEP = 1;
const DEFAULT_REST_SEC = 90;
/** iPhone SE class heights: shrink the ring so Log set + actions stay on screen. */
const SHORT_SCREEN_PT = 700;
const SHORT_RING_PT = 136;

/** s63 Live workout HUD: rest ring centrepiece, set circles, steppers, Log set, Swap / Skip / Finish. */
export const LiveWorkoutScreen = () => {
  const exercises = useWorkoutStore((s) => s.exercises);
  const exerciseIndex = useWorkoutStore((s) => s.exerciseIndex);
  const setIndex = useWorkoutStore((s) => s.setIndex);
  const sets = useWorkoutStore((s) => s.sets);
  const paused = useWorkoutStore((s) => s.paused);
  const startedAt = useWorkoutStore((s) => s.startedAt);
  const kcal = useWorkoutStore((s) => s.kcal);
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

  useOpenTiming();
  const [, setTick] = useState(0);
  const ex = exercises[exerciseIndex];
  const restSec = ex?.restSec ?? DEFAULT_REST_SEC;
  const rest = useRestTimer(restSec);
  const keyboardOpen = useKeyboardOpen();
  const ctaPop = usePopOnChange(logged);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  // `finish()` stamps `finished` synchronously: leave for the complete screen now; the
  // complete (tier changes) lands there when the network returns.
  useEffect(() => {
    if (!finished) return;
    void useWorkoutStore.getState().finish();
    router.replace("/workout/complete");
  }, [finished]);

  // Elapsed clock (timestamp based; the tick only redraws it).
  useEffect(() => {
    if (!startedAt || paused || finished) return;
    const id = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [startedAt, paused, finished]);

  const unit = useLoadUnit();
  // Bodyweight lifts log added load ("+ kg added"); dumbbell lifts log one dumbbell ("KG PER HAND").
  const loadMeta = useExerciseLoadMeta(ex);
  const elapsed = formatClock(useWorkoutStore.getState().elapsedSec());

  const handleClose = () => router.back();
  const handleFinish = () => void useWorkoutStore.getState().finish();
  const handleLog = () => {
    Keyboard.dismiss();
    const correcting = editingSet !== null;
    void logSet();
    // A new set starts this exercise's rest; correcting an earlier set does not.
    if (!correcting) rest.start(restSec);
  };
  const logLabel = paused ? LIVE.resume : editingSet !== null ? LIVE.updateSet(editingSet) : LIVE.logSet(setIndex);

  return (
    <ScreenFixed style={{ paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.xs }}>
      {/* Keyboard up: the ring hides so steppers + Log stay above it. Tap outside = dismiss. */}
      <TouchableWithoutFeedback accessible={false} onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView behavior="padding" style={styles.flex}>
          <View style={sx("flex-row items-center justify-between")}>
            <RoundButton label="Close workout" onPress={handleClose}>
              <X size={16} color={color.onSurface} strokeWidth={2.5} />
            </RoundButton>
            <ExerciseSegments total={exercises.length} current={exerciseIndex + 1} />
            <RoundButton label={paused ? "Resume" : "Pause"} onPress={togglePause}>
              {paused ? (
                <Play size={16} color={color.onSurface} fill={color.onSurface} />
              ) : (
                <Pause size={16} color={color.onSurface} fill={color.onSurface} />
              )}
            </RoundButton>
          </View>

          <View style={sx("mt-3 flex-row gap-2")}>
            <HudChip Icon={Clock3} value={elapsed} />
            <HudChip Icon={Flame} value={`${kcal} kcal`} tint={color.streakFire} />
          </View>

          <View
            style={sx(
              "mt-3 flex-row items-center gap-[14px] rounded-md border border-surface-container-high bg-surface-container-low p-[14px]",
            )}
          >
            <PhotoThumb source={exercisePhoto(ex?.name ?? "", exerciseIndex)} size={56} shape="tile" />
            <View style={sx("min-w-0 flex-1")}>
              <Text numberOfLines={2} style={sx("font-headline text-headline-sm text-on-surface")}>
                {ex?.name ?? "—"}
              </Text>
              {ex?.targetReps ? (
                <Text style={sx("mt-1 font-label text-label-md text-primary-fixed")}>{LIVE.repRange(ex.targetReps)}</Text>
              ) : null}
            </View>
          </View>

          <View style={sx("min-h-0 flex-1 items-center justify-center py-space-sm")}>
            {keyboardOpen ? null : (
              <RestRing
                left={rest.left}
                pct={rest.pct}
                word={rest.word}
                resting={rest.resting}
                onSkip={rest.skip}
                size={height < SHORT_SCREEN_PT ? SHORT_RING_PT : RING_PT}
              />
            )}
          </View>

          <SetChips
            formatLoad={(kg) => formatLoad(kg, unit)}
            sets={sets}
            setIndex={setIndex}
            editingSet={editingSet}
            targetReps={ex?.targetReps ?? "—"}
            onSelect={selectSet}
          />

          <View style={sx("mt-3 flex-row gap-3")}>
            <SetStepper
              label={loadLabel(unit, loadMeta?.scoring, loadMeta?.perHand)}
              unit={unit === "kg" ? "kilograms" : "pounds"}
              value={toDisplayLoad(draft.weightKg, unit)}
              onStep={(dir) => adjustDraft("weightKg", dir * loadStepKg(unit))}
              onCommit={(v) => setDraftValue("weightKg", fromDisplayLoad(v, unit))}
              disabled={paused}
            />
            <SetStepper
              label={LIVE.reps}
              unit="reps"
              value={draft.reps}
              onStep={(dir) => adjustDraft("reps", dir * REPS_STEP)}
              onCommit={(v) => setDraftValue("reps", v)}
              disabled={paused}
            />
          </View>

          <LimeCta
            label={logLabel}
            onPress={paused ? togglePause : handleLog}
            iconLeading
            icon={
              paused ? (
                <Play size={20} color={color.onPrimaryFixed} fill={color.onPrimaryFixed} />
              ) : (
                <Animated.View style={ctaPop}>
                  <Check size={22} color={color.onPrimaryFixed} strokeWidth={3} />
                </Animated.View>
              )
            }
            style={styles.cta}
          />
          <View style={sx("mt-1 flex-row items-center justify-between px-3")}>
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
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </ScreenFixed>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  /** Spec §4.11: 64 pt thumb-reach CTA. */
  cta: { height: 64, marginTop: space.md },
});
