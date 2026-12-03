import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { grid } from "@/theme/r5";
import { Txt } from "@/ui/kit";
import { useReducedMotion } from "@/ui/motion";
import { DUR } from "@/ui/motion/motion-tokens";

type Props = {
  readonly text: string;
  /** `danger` for a failed save; default body ink for limits and offline notes. */
  readonly danger?: boolean;
  readonly center?: boolean;
  /** One action beside the line (`Reload`). */
  readonly action?: ReactNode;
};

/**
 * One status line (limit hit, offline, save failed). It fades in over 160 ms so the rows under
 * it do not seem to jump for no reason; reduced motion shows it at once. VoiceOver reads it.
 */
export const NoticeLine = ({ text, danger = false, center = false, action }: Props) => {
  const reduced = useReducedMotion();
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      entering={reduced ? undefined : FadeIn.duration(DUR.quick)}
      style={styles.row}
    >
      <Txt role="bodySm" ink={danger ? "danger" : "body"} center={center} style={styles.flex}>
        {text}
      </Txt>
      {action}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  flex: { minWidth: 0, flex: 1 },
});
