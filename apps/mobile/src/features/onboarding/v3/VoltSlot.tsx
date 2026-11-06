import { useFocusEffect } from "expo-router";
import { useCallback, useRef, type ComponentRef } from "react";
import { View } from "react-native";

import { volt } from "@/features/volt";

import { useQuizSpot } from "./you/quiz-spot";

/** Body rects from the Volt spec (arch §4.1/§4.3): md 48×60 quiz spot, lg 96×120 centre; + shadow. */
const SIZE = {
  md: { w: 48, h: 60, shadow: 10 },
  lg: { w: 96, h: 120, shadow: 18 },
} as const;

type Props = { readonly size?: keyof typeof SIZE };

/**
 * Where the persistent `VoltHost` (layout) draws Volt (AMI-195). An empty spacer the size of
 * Volt + shadow, so screens keep the Stitch layout; on focus it moves Volt to this spot
 * (`quiz` top-left, `center` on give-backs) and the quiz slot reports its measured top so the
 * host lines up with the bubble. Decorative: hidden from screen readers. Screens that want an
 * arrival state or a nudge call `useVoltScene` too (runs after this, so it wins).
 */
export const VoltSlot = ({ size = "md" }: Props) => {
  const s = SIZE[size];
  const ref = useRef<ComponentRef<typeof View>>(null);
  const setTop = useQuizSpot((st) => st.setTop);
  const slot = size === "lg" ? "center" : "quiz";

  useFocusEffect(
    useCallback(() => {
      volt.setSlot(slot);
      if (slot === "quiz") ref.current?.measureInWindow((_x: number, y: number) => setTop(y));
    }, [slot, setTop]),
  );

  return (
    <View
      ref={ref}
      collapsable={false}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={() => {
        if (slot === "quiz") ref.current?.measureInWindow((_x: number, y: number) => setTop(y));
      }}
      style={{ width: s.w, height: s.h + s.shadow }}
    />
  );
};
