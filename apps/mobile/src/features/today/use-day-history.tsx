import { router } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { getDayHistory, type DayHistory } from "@/lib/api";

import { DayHistorySheet, hasHistory } from "./DayHistorySheet";

/** History hub on `Workouts`, anchored to the week holding `date` (spec r6-discoverability §5). */
export const openAllHistory = (date: string): void =>
  router.push({ pathname: "/(tabs)/history", params: { tab: "workouts", anchor: date } });

/**
 * Tap a strip day: select it (existing behavior) and open its history when there is anything to show.
 * Future days and empty days only select. A failed fetch never blocks the selection.
 * `All history` closes the sheet first and opens the hub once the sheet has left the screen.
 */
export const useDayHistory = (
  weekDates: readonly string[],
  today: string,
  selectDay: (index: number) => void,
) => {
  const [history, setHistory] = useState<DayHistory | null>(null);
  const [open, setOpen] = useState(false);
  const goTo = useRef<string | null>(null);

  const onSelectDay = useCallback(
    (index: number) => {
      selectDay(index);
      const date = weekDates[index];
      if (!date || date > today) return;
      void getDayHistory(date)
        .then((h) => {
          if (!hasHistory(h)) return;
          setHistory(h);
          setOpen(true);
        })
        .catch(() => undefined);
    },
    [selectDay, weekDates, today],
  );

  const close = useCallback(() => setOpen(false), []);
  const handleAllHistory = useCallback((date: string) => {
    goTo.current = date;
    setOpen(false);
  }, []);
  const handleClosed = useCallback(() => {
    const date = goTo.current;
    goTo.current = null;
    if (date) openAllHistory(date);
  }, []);

  const sheet = (
    <DayHistorySheet history={history} visible={open} onClose={close} onAllHistory={handleAllHistory} onClosed={handleClosed} />
  );
  return { onSelectDay, sheet };
};
