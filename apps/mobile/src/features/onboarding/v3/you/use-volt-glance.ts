import { useCallback, useEffect, useRef } from "react";

import { volt } from "@/features/volt";

const SETTLE_MS = 900;

/**
 * Volt's eyes follow a moving control (age wheel, rulers, focus taps): `look(pt)` on each value
 * change, eyes return to the clip pose after 900 ms of no input. Callers already throttle to
 * value changes (snap index), so this never runs per frame.
 */
export const useVoltGlance = () => {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      volt.lookAt(null);
    },
    [],
  );

  return useCallback((pt: { x: number; y: number }) => {
    volt.lookAt(pt);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => volt.lookAt(null), SETTLE_MS);
  }, []);
};
