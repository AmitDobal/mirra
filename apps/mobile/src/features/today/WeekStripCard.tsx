import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { memo, useEffect, useMemo } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";

import type { AttendanceState, PlanDay } from "@/lib/api";
import { localTodayIso } from "@/lib/datetime";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Txt, hitSlopFor } from "@/ui/kit";

import { useAttendanceStore } from "./attendance-store";
import { DayMarker } from "./DayMarker";
import { buildStrip, markerFor, mondayOf, type DayMarker as Marker } from "./week-strip-model";

const WEEKDAY_FORMAT: Intl.DateTimeFormatOptions = { weekday: "long" };

/** Presence never shows for future days; "none" shows nothing (no guilt styling). */
export const presenceFor = (
  date: string | undefined,
  today: string,
  attendance: Readonly<Record<string, AttendanceState>>,
): AttendanceState =>
  date && date <= today ? (attendance[date] ?? "none") : "none";

const dayLabel = (date: string, dayNum: number, marker: Marker) => {
  const weekday = new Date(`${date}T12:00:00`).toLocaleDateString("en-US", WEEKDAY_FORMAT);
  const base = `${weekday} ${dayNum}`;
  if (marker === "flame") return `${base}, workout done`;
  return marker === "dot" ? `${base}, you were here` : base;
};

type Props = {
  readonly weekDays: readonly PlanDay[];
  readonly dayIndex: number;
  /** Presence by date from `attendance-store`; markers fade in once loaded. */
  readonly attendance?: Readonly<Record<string, AttendanceState>>;
  /** Local today (`YYYY-MM-DD`); later days never get a marker. */
  readonly today?: string;
  readonly onPrev: () => void;
  readonly onNext: () => void;
  readonly onSelectDay: (index: number) => void;
};

const ARROW = 32;

const Arrow = ({ label, Icon, onPress }: { label: string; Icon: typeof ChevronLeft; onPress: () => void }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    hitSlop={hitSlopFor(ARROW)}
    onPress={onPress}
    style={({ pressed }) => [styles.arrow, pressed ? styles.dim : null]}
  >
    <Icon size={18} color={tone.textBody} />
  </Pressable>
);

/** Week strip (r5): one 44 pt target per day. Flame = workout done, muted dot = presence only. */
export const WeekStripCard = memo(({
  weekDays,
  dayIndex,
  attendance = {},
  today = localTodayIso(),
  onPrev,
  onNext,
  onSelectDay,
}: Props) => {
  const workoutByDate = useAttendanceStore((s) => s.workoutByDate);
  const loadAttendance = useAttendanceStore((s) => s.load);
  const planDates = useMemo(() => weekDays.map((d) => d.date), [weekDays]);
  const strip = useMemo(() => buildStrip(planDates, dayIndex, today), [planDates, dayIndex, today]);
  const noPlan = planDates.length === 0;

  // No plan yet: the screen only loads presence for plan weeks, so fetch the real week here.
  useEffect(() => {
    if (noPlan) void loadAttendance(mondayOf(today));
  }, [noPlan, loadAttendance, today]);

  return (
    <View style={styles.strip}>
      <Arrow label="Previous day" Icon={ChevronLeft} onPress={onPrev} />
      <View style={styles.days}>
        {strip.map((day) => {
          const marker = markerFor(day.date, today, attendance, workoutByDate);
          const ring = day.isToday && !day.selected;
          return (
            <Pressable
              key={day.date}
              accessibilityRole="button"
              accessibilityLabel={dayLabel(day.date, day.dayNum, marker)}
              accessibilityState={{ selected: day.selected }}
              onPress={() => onSelectDay(day.index)}
              style={styles.day}
            >
              <Txt role="caption" color={day.selected ? tone.accent : tone.textMuted}>
                {day.letter}
              </Txt>
              <View
                // Remount on state change: Android drops borderRadius when a fill is added late.
                key={day.selected ? "selected" : ring ? "ring" : "plain"}
                style={[styles.circle, day.selected ? styles.selected : null, ring ? styles.todayRing : null]}
              >
                <Txt role="buttonSm" color={day.selected ? tone.onAccent : ring ? tone.accent : tone.text}>
                  {day.dayNum}
                </Txt>
              </View>
              <DayMarker marker={marker} />
            </Pressable>
          );
        })}
      </View>
      <Arrow label="Next day" Icon={ChevronRight} onPress={onNext} />
    </View>
  );
});
WeekStripCard.displayName = "WeekStripCard";

const CIRCLE = 32;

/**
 * Explicit radius + a fixed box in every state, so only colours change (Android drew a
 * late-filled circle as a square). No glow: depth is the fill (spec r5-revamp §1 rule 4).
 */
const styles = StyleSheet.create({
  strip: {
    flexDirection: "row",
    alignItems: "center",
    gap: grid.x1,
    borderRadius: radii.tile,
    paddingHorizontal: grid.x2,
    paddingVertical: grid.x2,
    backgroundColor: tone.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: tone.hairline,
  },
  days: { flex: 1, flexDirection: "row" },
  day: { flex: 1, minHeight: layout.tapMin + grid.x4, alignItems: "center", justifyContent: "center", gap: 2 },
  arrow: { width: ARROW, height: ARROW, alignItems: "center", justifyContent: "center", borderRadius: radii.pill },
  dim: { opacity: 0.6 },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    borderWidth: 1.5,
    borderColor: "transparent",
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({ android: { overflow: "hidden" as const }, default: {} }),
  },
  selected: { backgroundColor: tone.accent, borderColor: tone.accent },
  todayRing: { borderColor: tone.accent },
});
