import { Camera, ChevronsLeftRight } from "lucide-react-native";
import { useState } from "react";
import { Image, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";

import { COMPARE } from "@/content/progress";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Tag } from "@/ui/kit";

export type SplitSide = { readonly uri: string | null; readonly chip: string; readonly label: string };

type Props = {
  /** Older photo, revealed on the left of the handle. */
  readonly left: SplitSide;
  /** Newer photo, under the handle on the right. */
  readonly right: SplitSide;
  /** Fixed frame height; omit to fill the parent. */
  readonly height?: number;
};

const EDGE = 0.06;
const STEP = 0.1;
const HANDLE = layout.tapMin;

const Photo = ({ side, width }: { readonly side: SplitSide; readonly width: number }) =>
  side.uri ? (
    <Image source={{ uri: side.uri }} accessibilityLabel={side.label} resizeMode="cover" style={[styles.photo, { width }]} />
  ) : (
    <View style={[styles.photo, styles.missing, { width }]}>
      <Camera size={28} color={tone.textMuted} />
    </View>
  );

/**
 * Before / after split in a plain dark frame (spec §5: user photos carry no text). The two
 * dates sit in a row under the frame. Transform-only: the left photo lives in a full-width
 * window slid left, its image slid back by the same amount, so dragging never relayouts.
 * The handle follows the finger on the UI thread; vertical swipes still scroll the page.
 * The layers inside the frame are stacked on purpose (it is one picture, not page content).
 */
export const PhotoSplit = ({ left, right, height }: Props) => {
  const [width, setWidth] = useState(0);
  const pos = useSharedValue(0);
  const w = useSharedValue(0);

  const onLayout = (e: LayoutChangeEvent) => {
    const next = Math.round(e.nativeEvent.layout.width);
    if (next === width) return;
    setWidth(next);
    w.value = next;
    pos.value = next / 2;
  };

  const pan = usePanGesture({
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    onUpdate: (e) => {
      "worklet";
      const max = w.value * (1 - EDGE);
      const min = w.value * EDGE;
      pos.value = Math.min(max, Math.max(min, pos.value + e.changeX));
    },
  });

  const windowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: pos.value - w.value }] }));
  const imageStyle = useAnimatedStyle(() => ({ transform: [{ translateX: w.value - pos.value }] }));
  const lineStyle = useAnimatedStyle(() => ({ transform: [{ translateX: pos.value - 1 }] }));

  const nudge = (dir: 1 | -1) => {
    const ww = w.value;
    pos.value = Math.min(ww * (1 - EDGE), Math.max(ww * EDGE, pos.value + dir * STEP * ww));
  };

  return (
    <View style={height === undefined ? styles.fill : null}>
      <GestureDetector gesture={pan}>
        <View onLayout={onLayout} style={[styles.frame, height === undefined ? styles.fill : { height }]}>
          {width > 0 ? (
            <>
              <Photo side={right} width={width} />
              <Animated.View style={[styles.window, { width }, windowStyle]}>
                <Animated.View style={[styles.abs, imageStyle]}>
                  <Photo side={left} width={width} />
                </Animated.View>
              </Animated.View>
              <Animated.View pointerEvents="none" style={[styles.line, lineStyle]}>
                <View style={styles.handle}>
                  <ChevronsLeftRight size={22} color={tone.onAccent} />
                </View>
              </Animated.View>
            </>
          ) : null}
          <View
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={`${left.label}, ${right.label}. ${COMPARE.dragHint}`}
            accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
            onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === "increment" ? 1 : -1)}
            style={StyleSheet.absoluteFill}
          />
        </View>
      </GestureDetector>
      <View style={styles.dates}>
        <Tag label={left.chip} />
        <Tag tone="lime" label={right.chip} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  frame: { overflow: "hidden", borderRadius: radii.thumb, backgroundColor: tone.card },
  abs: { position: "absolute", top: 0, bottom: 0, left: 0 },
  photo: { position: "absolute", top: 0, bottom: 0, left: 0 },
  missing: { alignItems: "center", justifyContent: "center", backgroundColor: tone.cardRaised },
  window: { position: "absolute", top: 0, bottom: 0, left: 0, overflow: "hidden" },
  line: { position: "absolute", top: 0, bottom: 0, left: 0, width: 2, justifyContent: "center", backgroundColor: tone.accent },
  handle: {
    width: HANDLE,
    height: HANDLE,
    marginLeft: 1 - HANDLE / 2,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.accent,
  },
  dates: { flexDirection: "row", justifyContent: "space-between", gap: grid.x2, marginTop: grid.x2 },
});
