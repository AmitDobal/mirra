import { useEffect, useState } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

import { DashedRule, Dot, Segment, type ChartPoint } from "./ChartLine";
import { fmtKcal } from "./history-model";
import type { ChartView } from "./history-view";

const PLOT_H = 128;
const TICK_H = 22;
const MAX_BAR_W = 26;
const GAP_DOT = 6;
/** Right gutter holding the target number, so it never sits on a bar (s54 README deviation). */
const LABEL_W = 44;
const LINE_SCALE = 0.85;
/** §5: r5 §7.3: History bars grow from the baseline on range change, 420 ms ease-out. */
const GROW_MS = 420;

type Props = {
  readonly view: ChartView;
  readonly target: number | null;
  /** Workout minutes per bar, drawn as a line when `showWorkouts`. */
  readonly minutes: readonly number[];
  readonly showWorkouts: boolean;
  /** Replays the grow when it changes (new window, or data first lands). */
  readonly growKey: string;
  readonly empty: string | null;
};

/** Kcal bars (lime under / lilac over), dashed target with its number, optional minutes line. */
export const BarPlot = ({ view, target, minutes, showWorkouts, growKey, empty }: Props) => {
  const [width, setWidth] = useState(0);
  const handleLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const reduced = useReducedMotion();
  const grow = useSharedValue(1);

  useEffect(() => {
    if (reduced) {
      grow.value = 1;
      return;
    }
    grow.value = 0;
    grow.value = withTiming(1, { duration: GROW_MS, easing: Easing.out(Easing.cubic) });
  }, [growKey, reduced, grow]);
  const growStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: grow.value }] }));

  const plotW = Math.max(0, width - (view.targetRatio !== null ? LABEL_W : 0));
  const n = view.bars.length;
  const colW = n > 0 ? plotW / n : 0;
  const barW = Math.max(3, Math.min(MAX_BAR_W, colW * 0.6));
  const cx = (i: number) => (i + 0.5) * colW;
  const lineTop = view.targetRatio !== null ? PLOT_H - Math.min(1, view.targetRatio) * PLOT_H : null;

  const maxMin = Math.max(1, ...minutes);
  const points: Array<ChartPoint & { readonly i: number }> = minutes.flatMap((m, i) =>
    m > 0 ? [{ i, x: cx(i), y: PLOT_H - (m / maxMin) * PLOT_H * LINE_SCALE }] : [],
  );

  return (
    <View onLayout={handleLayout} style={{ height: PLOT_H + TICK_H }}>
      {width > 0 ? (
        <>
          {lineTop !== null && target ? (
            <>
              <DashedRule top={lineTop} width={plotW} tint={color.outlineVariant} />
              <Text
                numberOfLines={1}
                style={[sx("font-label text-label-md text-on-surface-variant"), styles.target, { top: lineTop - 8 }]}
              >
                {fmtKcal(target)}
              </Text>
            </>
          ) : null}
          <Animated.View pointerEvents="none" style={[styles.bars, { width: plotW }, growStyle]}>
            {view.bars.map((b, i) => {
              if (b.kind === "future") return null;
              const gap = b.kind === "gap";
              const w = gap ? GAP_DOT : barW;
              return (
                <View
                  key={b.date}
                  style={{
                    position: "absolute",
                    left: cx(i) - w / 2,
                    bottom: 0,
                    width: w,
                    height: gap ? GAP_DOT : Math.max(w, b.ratio * PLOT_H),
                    borderRadius: w / 2,
                    backgroundColor:
                      b.kind === "over" ? color.secondary : gap ? color.surfaceContainerHighest : color.primaryFixed,
                  }}
                />
              );
            })}
          </Animated.View>
          {showWorkouts && points.length > 0 ? (
            <Animated.View pointerEvents="none" entering={reduced ? undefined : FadeIn.duration(180)} style={styles.line}>
              {points.slice(1).map((p, k) => {
                const prev = points[k];
                return prev ? <Segment key={`s-${p.i}`} from={prev} to={p} /> : null;
              })}
              {points.map((p) => (
                <Dot key={`d-${p.i}`} at={p} size={n > 7 ? 5 : 8} />
              ))}
            </Animated.View>
          ) : null}
          {empty ? (
            <View pointerEvents="none" style={[styles.empty, { width: plotW }]}>
              <Text style={sx("font-body-medium text-body-md text-on-surface-variant")}>{empty}</Text>
            </View>
          ) : null}
          {view.bars.map((b, i) =>
            b.tick ? (
              <Text
                key={`t-${b.date}`}
                style={[
                  sx("font-label-bold text-label-caps text-on-surface-variant"),
                  styles.tick,
                  { left: cx(i) - 14 },
                ]}
              >
                {b.tick}
              </Text>
            ) : null,
          )}
        </>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  bars: { position: "absolute", left: 0, top: 0, height: PLOT_H, transformOrigin: "bottom" },
  line: { position: "absolute", left: 0, right: 0, top: 0, height: PLOT_H },
  empty: { position: "absolute", left: 0, top: 0, height: PLOT_H, alignItems: "center", justifyContent: "center" },
  target: { position: "absolute", right: 0, width: LABEL_W, textAlign: "right", fontVariant: ["tabular-nums"] },
  tick: { position: "absolute", top: PLOT_H + 8, width: 28, textAlign: "center" },
});
