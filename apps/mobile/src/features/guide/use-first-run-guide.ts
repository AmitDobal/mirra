import { useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useCallback, useEffect, useRef, useState } from "react";

import { getAuthUserId, hasSession } from "@/lib/auth";
import { sheetStack } from "@/ui/kit/sheet-stack";
import { DUR } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

import { createGuideFlag, phaseOnFocus, softAskAllowed, type GuidePhase } from "./guide-flag";

const flag = createGuideFlag({
  get: (key) => SecureStore.getItemAsync(key),
  set: (key, value) => SecureStore.setItemAsync(key, value),
});

/** After Today's entrance, so the sheet does not fight it (spec r6-discoverability §3). */
export const GUIDE_DELAY_MS = 400;

/**
 * First-run guide on Today: opens once per user id, the first time Today gains focus. The
 * flag is written as the sheet opens. It goes through `sheetStack.presentAfterSheets`, and
 * the alerts soft-ask waits for the next focus (`softAskOk`), so two modals never collide.
 * `cheer` is true for 600 ms after the sheet leaves: Today's Volt hops once (not under
 * reduced motion). A deep link that lands elsewhere never mounts Today, so it never opens.
 */
export const useFirstRunGuide = () => {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<GuidePhase>("checking");
  const [cheer, setCheer] = useState(false);
  /** The guide opened on this visit: Volt's line invites a question until Today remounts. */
  const [firstVisit, setFirstVisit] = useState(false);
  const cheerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useFocusEffect(
    useCallback(() => {
      setPhase(phaseOnFocus);
      let live = true;
      const timer = setTimeout(() => {
        void (async () => {
          const userId = hasSession() ? getAuthUserId() : null;
          const due = await flag.due(userId);
          if (!live) return;
          if (!due || !userId) {
            setPhase((p) => (p === "checking" ? "clear" : p));
            return;
          }
          void flag.markOpened(userId, Date.now());
          sheetStack.presentAfterSheets(() => {
            setFirstVisit(true);
            setPhase("guide");
          });
        })();
      }, GUIDE_DELAY_MS);
      return () => {
        live = false;
        clearTimeout(timer);
      };
    }, []),
  );

  useEffect(
    () => () => {
      if (cheerTimer.current) clearTimeout(cheerTimer.current);
    },
    [],
  );

  const close = useCallback(() => setPhase((p) => (p === "guide" ? "closed" : p)), []);

  const handleClosed = useCallback(() => {
    if (reduced) return;
    setCheer(true);
    cheerTimer.current = setTimeout(() => setCheer(false), DUR.long);
  }, [reduced]);

  return {
    visible: phase === "guide",
    close,
    onClosed: handleClosed,
    cheer,
    firstVisit,
    softAskOk: softAskAllowed(phase),
  };
};
