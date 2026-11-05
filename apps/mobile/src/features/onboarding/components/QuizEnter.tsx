import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated from "react-native-reanimated";

import { entrance, useReducedMotion } from "@/ui/motion";

type QuizEnterProps = {
  /** Stagger slot: 0 = title block, then option rows (first 6 animate). */
  readonly index: number;
  readonly children: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
};

/**
 * §5 content entrance on first mount (8 pt rise + fade, 240 ms, 30 ms stagger). Back
 * navigation does not replay it (the screen stays mounted); reduced motion renders static.
 */
export const QuizEnter = ({ index, children, style }: QuizEnterProps) => {
  const reduced = useReducedMotion();
  return (
    <Animated.View entering={entrance(index, reduced)} style={style}>
      {children}
    </Animated.View>
  );
};
