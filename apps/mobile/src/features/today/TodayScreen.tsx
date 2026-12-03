import { router, useFocusEffect, useIsFocused } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { SoftAskSheet } from "@/features/alerts/SoftAskSheet";
import { useAlertsStore } from "@/features/alerts/alerts-store";
import { adjustedMinutes, useTodayAdjustStore } from "@/features/checkin/adjust-store";
import { openCheckIn } from "@/features/checkin/open-check-in";
import { selectLoggedKcal, useFuelStore } from "@/features/fuel/fuel-store";
import { selectHasOpenPlannedMeal, useMealPlanStore } from "@/features/fuel/meal-plan-store";
import { useBadgeStore } from "@/features/rank/badge-store";
import { rankChipModel } from "@/features/rank/rank-meta";
import { useWorkoutStore } from "@/features/workout/workout-store";
import { kcalStatus } from "@/lib/accountability";
import { type DailyGoal, type NextAction } from "@/lib/api";
import { localTodayIso } from "@/lib/datetime";
import { layout } from "@/theme/r5";
import { Enter, Screen } from "@/ui/kit";

import { useAttendanceStore } from "./attendance-store";
import { CoachLine } from "./CoachLine";
import { resolveGoalRoute } from "./goal-routes";
import { RoutineRail } from "./RoutineRail";
import { useStreakStore } from "./streak-store";
import { todayCoach } from "./today-coach";
import { streakRow } from "./today-model";
import { useTodayStore } from "./today-store";
import { TodayHeader } from "./TodayHeader";
import { TodayHeroCard } from "./TodayHeroCard";
import { GoalChecklist, NextStepCard, NextStepError } from "./TodayNext";
import { TodayNotice } from "./TodayNotice";
import { CheckInRow, StreakRow, WeeklyPhotoRow } from "./TodayRows";
import { TodayTargets } from "./TodayTargets";
import { useDayHistory } from "./use-day-history";
import { useRoutineEdit } from "./use-routine-edit";
import { useTodayActions } from "./use-today-actions";
import { useVoiceCueOnFocus } from "./use-voice-cue";
import { WeekStripCard } from "./WeekStripCard";

const openAlerts = () => router.push("/(tabs)/alerts");
const openFuel = () => router.push("/(tabs)/fuel");

/**
 * Today home (r5, spec docs/02-design/r5-revamp.md §8). One job: what do I do now?
 * Fixed header → week strip → Volt's one line → lime hero with the one primary action →
 * two numbers → today's lifts → rows (check-in, streak) → next step and checklist.
 * Sections rise in once on mount; tab switches and pull-to-refresh do not replay it.
 */
export const TodayScreen = () => {
  const workout = useTodayStore((s) => s.workout);
  const weekDays = useTodayStore((s) => s.weekDays);
  const dayIndex = useTodayStore((s) => s.dayIndex);
  const checkInDue = useTodayStore((s) => s.checkInDue);
  const missedYesterday = useTodayStore((s) => s.missedYesterday);
  const notice = useTodayStore((s) => s.notice);
  const kcalTarget = useTodayStore((s) => s.kcalTarget);
  const hydrate = useTodayStore((s) => s.hydrate);
  const swapDay = useTodayStore((s) => s.swapDay);
  const shiftWeek = useTodayStore((s) => s.shiftWeek);
  const selectDay = useTodayStore((s) => s.selectDay);
  const setNotice = useTodayStore((s) => s.setNotice);
  const clearNotice = useTodayStore((s) => s.clearNotice);
  const meals = useFuelStore((s) => s.meals);
  const target = useFuelStore((s) => s.target);
  const adjustment = useTodayAdjustStore((s) => s.adjustment);
  const hydrateFuel = useFuelStore((s) => s.hydrate);
  const hydratePlan = useMealPlanStore((s) => s.hydrate);
  const ensureAfterOnboarding = useMealPlanStore((s) => s.ensureAfterOnboarding);
  const hasOpenPlannedMeal = useMealPlanStore(selectHasOpenPlannedMeal);
  const startWorkout = useWorkoutStore((s) => s.start);
  const { actions, failed: actionsFailed, refetch: refetchActions } = useTodayActions();
  useVoiceCueOnFocus();
  const [refreshing, setRefreshing] = useState(false);
  const unreadAlerts = useAlertsStore((s) => s.unreadCount);

  const attendance = useAttendanceStore((s) => s.byDate);
  const loadAttendance = useAttendanceStore((s) => s.load);
  const serverToday = useAttendanceStore((s) => s.today);
  const streak = useStreakStore((s) => s.checkIn);
  const loadStreak = useStreakStore((s) => s.load);
  const badgeData = useBadgeStore((s) => s.data);
  const loadBadges = useBadgeStore((s) => s.load);
  const streakModel = useMemo(() => streakRow(streak, rankChipModel(badgeData)?.label ?? null), [streak, badgeData]);
  const todayDate = serverToday ?? localTodayIso();
  const weekDates = useMemo(() => weekDays.map((d) => d.date), [weekDays]);
  const { onSelectDay, sheet: dayHistorySheet } = useDayHistory(weekDates, todayDate, selectDay);

  const reload = useCallback(async () => {
    await Promise.all([hydrate(), hydrateFuel(), hydratePlan(), refetchActions()]);
    void ensureAfterOnboarding();
    void loadAttendance(useTodayStore.getState().weekDays[0]?.date);
    void loadStreak();
    void loadBadges();
  }, [hydrate, hydrateFuel, hydratePlan, ensureAfterOnboarding, refetchActions, loadAttendance, loadStreak, loadBadges]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await reload().finally(() => setRefreshing(false));
  }, [reload]);

  const logged = selectLoggedKcal(meals);
  const fuelTarget = target || kcalTarget || 0;
  const kcal = kcalStatus(logged, fuelTarget);
  const activeDay = weekDays[dayIndex];
  const viewingToday = !activeDay || activeDay.date === todayDate;

  const minutes = adjustedMinutes(adjustment, activeDay?.date ?? todayDate, workout?.durationMin ?? 0);
  const exercises = workout?.exercises;
  const totalSets = useMemo(() => (exercises ?? []).reduce((n, e) => n + e.targetSets, 0), [exercises]);

  const workoutDone = totalSets > 0 && activeDay ? attendance[activeDay.date] === "active" : false;
  // The miss is about yesterday, so Volt only says it while the user looks at today.
  const coach = useMemo(
    () => todayCoach({ hasWorkout: Boolean(workout), workoutDone, minutes, missedYesterday: viewingToday && missedYesterday }),
    [workout, workoutDone, minutes, viewingToday, missedYesterday],
  );
  const focused = useIsFocused();

  const routineEdit = useRoutineEdit(workout, hydrate, setNotice);

  const handleStart = useCallback(() => {
    void startWorkout(workout).then(() => router.push("/workout/live"));
  }, [startWorkout, workout]);

  const handleOpenRoute = useCallback(
    (ctaRoute: string) => {
      const dest = resolveGoalRoute(ctaRoute, hasOpenPlannedMeal);
      if (dest.kind === "workout") return handleStart();
      router.push(dest.href);
    },
    [hasOpenPlannedMeal, handleStart],
  );
  const handleNext = useCallback((next: NextAction) => handleOpenRoute(next.ctaRoute), [handleOpenRoute]);
  const handleGoal = useCallback((goal: DailyGoal) => handleOpenRoute(goal.ctaRoute), [handleOpenRoute]);
  const handlePrev = useCallback(() => shiftWeek(-1), [shiftWeek]);
  const handleNextWeek = useCallback(() => shiftWeek(1), [shiftWeek]);

  // The hero already starts the workout: a "next step" that says the same thing is noise.
  const next = actions?.next ?? null;
  const showNext = actions ? !(next?.kind === "workout" && workout && !workoutDone) : false;

  return (
    <Screen
      dock
      header={<TodayHeader onBell={openAlerts} unreadCount={unreadAlerts} />}
      refreshing={refreshing}
      onRefresh={handleRefresh}
    >
      <View style={styles.group}>
        <TodayNotice notice={notice} onDismiss={clearNotice} />
        <WeekStripCard
          weekDays={weekDays}
          dayIndex={dayIndex}
          attendance={attendance}
          today={todayDate}
          onPrev={handlePrev}
          onNext={handleNextWeek}
          onSelectDay={onSelectDay}
        />
        <Enter index={0}>
          <CoachLine coach={coach} paused={!focused} />
        </Enter>
        <Enter index={1}>
          <TodayHeroCard
            title={workout?.title ?? "Rest and recover"}
            minutes={minutes}
            totalSets={totalSets}
            hasWorkout={Boolean(workout)}
            workoutDone={workoutDone}
            onStart={handleStart}
            onSwap={swapDay}
          />
        </Enter>
        <Enter index={2}>
          <TodayTargets
            minutes={minutes}
            workoutDone={workoutDone}
            fuelTarget={fuelTarget}
            fuelLeft={kcal.left}
            fuelOver={kcal.over}
            fuelOverBy={kcal.overBy}
            fuelPct={kcal.pct}
            onFuel={openFuel}
          />
        </Enter>
      </View>

      <Enter index={3} style={styles.section}>
        <RoutineRail exercises={exercises ?? []} onLongPressExercise={routineEdit.openActions} />
        <View style={styles.group}>
          {checkInDue ? <CheckInRow onPress={openCheckIn} /> : null}
          {streakModel ? <StreakRow row={streakModel} /> : null}
          <WeeklyPhotoRow todayDate={todayDate} />
        </View>
        {actions ? (
          <>
            {showNext ? <NextStepCard next={next} scenario={actions.scenario} onPress={handleNext} /> : null}
            <GoalChecklist goals={actions.goals} onPress={handleGoal} />
          </>
        ) : actionsFailed ? (
          <NextStepError onRetry={refetchActions} />
        ) : null}
      </Enter>

      {dayHistorySheet}
      {routineEdit.sheet}
      <SoftAskSheet />
    </Screen>
  );
};

const styles = StyleSheet.create({
  group: { gap: layout.gutter },
  section: { gap: layout.section, marginTop: layout.section },
});
