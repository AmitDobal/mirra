/**
 * Front + back anatomy. `layout="pair"`: side by side with captions (S36).
 * `layout="toggle"`: one figure under a Front / Back segmented control (S34).
 */
import { memo, useState } from "react";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { grid } from "@/theme/r5";
import { color, font, space } from "@/theme/tokens";
import { Chip } from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

import { AnatomyFigure } from "./AnatomyFigure";
import type { MuscleId } from "./muscle-ids";
import type { AnatomySex, AnatomySide } from "./paths";
import type { AnatomyMode } from "./region-fill";

export type AnatomyPairProps = {
  readonly sex: AnatomySex | null | undefined;
  readonly mode: AnatomyMode;
  /** Height of each figure in pt. */
  readonly height: number;
  readonly layout?: "pair" | "toggle";
  /** Toggle layout only: side shown first. */
  readonly initialSide?: AnatomySide;
  /** Pair layout only: "Front" / "Back" captions under each figure. */
  readonly captions?: boolean;
  readonly onPressMuscle?: (ids: readonly MuscleId[]) => void;
  readonly style?: StyleProp<ViewStyle>;
};

const SIDES: readonly AnatomySide[] = ["front", "back"];
const SIDE_LABEL: Record<AnatomySide, string> = { front: "Front", back: "Back" };

export const AnatomyPair = memo(function AnatomyPair({
  sex,
  mode,
  height,
  layout = "pair",
  initialSide = "front",
  captions = true,
  onPressMuscle,
  style,
}: AnatomyPairProps) {
  const [side, setSide] = useState<AnatomySide>(initialSide);
  const reduced = useReducedMotion();
  const o = useSharedValue(1);
  const fade = useAnimatedStyle(() => ({ opacity: o.value }));
  /** Front / Back: the new figure fades in over 160 ms (reduced motion: swaps at once). */
  const pick = (next: AnatomySide) => {
    if (next === side) return;
    setSide(next);
    if (reduced) return;
    o.value = 0;
    o.value = withTiming(1, { duration: DUR.quick });
  };

  if (layout === "toggle") {
    return (
      <View style={[styles.toggleWrap, style]}>
        <View style={styles.track} accessibilityRole="tablist">
          {SIDES.map((s) => (
            <View key={s} style={styles.segment}>
              <Chip
                label={SIDE_LABEL[s]}
                accessibilityLabel={`${SIDE_LABEL[s]} of body`}
                selected={s === side}
                onPress={() => pick(s)}
              />
            </View>
          ))}
        </View>
        <Animated.View style={[styles.stage, { height }, fade]}>
          <AnatomyFigure sex={sex} side={side} mode={mode} height={height} onPressMuscle={onPressMuscle} />
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={[styles.pair, style]}>
      {SIDES.map((s) => (
        <View key={s} style={styles.column}>
          <View style={[styles.stage, { height }]}>
            <AnatomyFigure sex={sex} side={s} mode={mode} height={height} onPressMuscle={onPressMuscle} />
          </View>
          {captions ? <Text style={styles.caption}>{SIDE_LABEL[s]}</Text> : null}
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  pair: { flexDirection: "row", gap: space.md, paddingTop: space.sm },
  column: { flex: 1, alignItems: "center" },
  stage: { width: "100%", alignItems: "center", justifyContent: "center" },
  caption: {
    marginTop: space.sm,
    fontFamily: font.headlineSemi,
    fontSize: 12,
    lineHeight: 16,
    color: color.onSurfaceVariant,
  },
  toggleWrap: { width: "100%", gap: 12 },
  /** Two equal lime-when-picked chips, the same switch as every other screen (audit P-04). */
  track: { flexDirection: "row", gap: grid.x2 },
  segment: { flex: 1 },
});
