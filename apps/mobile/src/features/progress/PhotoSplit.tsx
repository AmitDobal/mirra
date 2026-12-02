import { Camera, ChevronsLeftRight } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import { Image, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";

import { COMPARE } from "@/content/progress";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";

export type SplitSide = { readonly uri: string | null; readonly chip: string; readonly label: string };

type Props = {
  /** Older photo, revealed on the left of the handle. */
  readonly left: SplitSide;
  /** Newer photo, under the handle on the right (lime chip). */
  readonly right: SplitSide;
  /** s55 caps chips + small handle; s56 sentence-case chips + big round handle. */
  readonly look: "hero" | "full";
  /** Fixed height; omit with `flex` to fill the parent. */
  readonly height?: number;
  readonly children?: ReactNode;
};

const EDGE = 0.06;
const STEP = 0.1;

const Photo = ({ side, width }: { readonly side: SplitSide; readonly width: number }) =>
  side.uri ? (
    <Image source={{ uri: side.uri }} accessibilityLabel={side.label} resizeMode="cover" style={[styles.photo, { width }]} />
  ) : (
    <View style={[styles.photo, sx("items-center justify-center bg-surface-container-high"), { width }]}>
      <Camera size={28} color={color.onSurfaceVariant} />
    </View>
  );

const Chip = ({ text, lime, caps }: { readonly text: string; readonly lime: boolean; readonly caps: boolean }) => (
  <View
    style={sx(
      lime
        ? "rounded-full bg-primary-fixed px-[10px] py-1"
        : "rounded-full border border-surface-container-high bg-surface-container-low/80 px-[10px] py-1",
    )}
  >
    {caps ? (
      <CapsLabel tone={lime ? "dark" : "muted"} style={lime ? null : sx("text-on-surface")}>
        {text}
      </CapsLabel>
    ) : (
      <Text style={sx(`font-label-bold text-label-md ${lime ? "text-on-primary-fixed" : "text-on-surface"}`)}>{text}</Text>
    )}
  </View>
);

/**
 * Before/after split with one lime drag handle (s55 hero, s56 full-bleed). Transform-only:
 * the left photo sits in a full-width window slid left, its image slid back by the same amount,
 * so dragging never relayouts. Pan follows the finger on the UI thread; vertical swipes still scroll.
 */
export const PhotoSplit = ({ left, right, look, height, children }: Props) => {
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

  const caps = look === "hero";
  const handle = look === "hero" ? 36 : 44;
  return (
    <GestureDetector gesture={pan}>
      <View
        onLayout={onLayout}
        style={[
          sx("overflow-hidden rounded-lg border border-surface-container-high bg-surface-container-low"),
          height === undefined ? styles.fill : { height },
        ]}
      >
        {width > 0 ? (
          <>
            <Photo side={right} width={width} />
            <Animated.View style={[styles.window, { width }, windowStyle]}>
              <Animated.View style={[styles.abs, imageStyle]}>
                <Photo side={left} width={width} />
              </Animated.View>
            </Animated.View>
            <Animated.View pointerEvents="none" style={[styles.line, lineStyle]}>
              <View
                style={[
                  styles.handle,
                  { width: handle, height: handle, borderRadius: handle / 2, marginLeft: 1 - handle / 2 },
                ]}
              >
                <ChevronsLeftRight size={look === "hero" ? 18 : 22} color={color.onPrimaryFixed} />
              </View>
            </Animated.View>
          </>
        ) : null}
        {/* Own a11y node (not the container) so overlay buttons like Compare stay reachable. */}
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={`${left.label}, ${right.label}. ${COMPARE.dragHint}`}
          accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
          onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === "increment" ? 1 : -1)}
          style={StyleSheet.absoluteFill}
        />
        <View pointerEvents="none" style={styles.chipLeft}>
          <Chip text={left.chip} lime={false} caps={caps} />
        </View>
        <View pointerEvents="none" style={styles.chipRight}>
          <Chip text={right.chip} lime caps={caps} />
        </View>
        {children}
      </View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  abs: { position: "absolute", top: 0, bottom: 0, left: 0 },
  photo: { position: "absolute", top: 0, bottom: 0, left: 0 },
  window: { position: "absolute", top: 0, bottom: 0, left: 0, overflow: "hidden" },
  line: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 2,
    backgroundColor: color.primaryFixed,
    justifyContent: "center",
  },
  handle: { backgroundColor: color.primaryFixed, alignItems: "center", justifyContent: "center" },
  chipLeft: { position: "absolute", top: 16, left: 16 },
  chipRight: { position: "absolute", top: 16, right: 16 },
});
