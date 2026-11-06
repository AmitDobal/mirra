import { useEffect, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Path, Text as SvgText } from "react-native-svg";

import { chartDrawPlan } from "@/features/onboarding/reveal-motion";
import { color, font, type } from "@/theme/tokens";

import { buildGoalChartModel, type GoalChartData } from "./goal-chart-model";

const APath = Animated.createAnimatedComponent(Path);
const ACircle = Animated.createAnimatedComponent(Circle);

const BAND_OPACITY = 0.12;
const LINE_W = 3;
const START_R = 4;
const END_R = 6;
const LABEL_RISE = 14;
const END_LABEL_RISE = 20;

const trimTo = (d: GoalChartData, lastWeek: number): GoalChartData => {
  const cut = (s: readonly number[]) => s.slice(0, Math.max(2, lastWeek + 1));
  return { ...d, planned: cut(d.planned), optimistic: cut(d.optimistic), conservative: cut(d.conservative) };
};
// Reduced motion is decided by the caller (`chartDrawPlan`), so Reanimated must not second-guess it.
const OUT = { easing: Easing.bezier(0.16, 1, 0.3, 1), reduceMotion: ReduceMotion.Never };
const SOFT = { easing: Easing.bezier(0.33, 1, 0.68, 1), reduceMotion: ReduceMotion.Never };

type Props = {
  readonly data: GoalChartData;
  /** Fractional ETA week (line ends on the goal), null = full 12-week series. */
  readonly etaWeeks: number | null;
  /** "82 kg" over the start dot and "75 kg" / "~79 kg" over the end ring (S43c). */
  readonly startLabel: string;
  readonly endLabel: string | null;
  readonly height?: number;
  readonly reducedMotion: boolean;
  readonly accessibilityLabel: string;
};

/**
 * S43c path chart with draw-on (AMI-191): lime band fades to 12 %, the expected line draws
 * left to right over 900 ms, the goal ring pops last. Reduced motion renders the final chart.
 * Geometry is the shared `goal-chart-model` (onboarding variant); static screens keep `GoalChart`.
 */
export const AnimatedGoalChart = ({
  data,
  etaWeeks,
  startLabel,
  endLabel,
  height = 150,
  reducedMotion,
  accessibilityLabel,
}: Props) => {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));
  // S43c: the path, band and month axis all end at the ETA (the full series runs past it).
  const shown = etaWeeks === null ? data : trimTo(data, Math.ceil(etaWeeks));
  const m = width > 0 ? buildGoalChartModel({ data: shown, width, height, variant: "onboarding", etaWeeks }) : null;
  const len = Math.max(1, Math.ceil(m?.expectedLength ?? 1));

  const band = useSharedValue(0);
  const line = useSharedValue(0);
  const dot = useSharedValue(0);
  const ready = m !== null;

  useEffect(() => {
    if (!ready) return;
    const plan = chartDrawPlan(reducedMotion);
    if (!plan) {
      band.value = 1;
      line.value = 1;
      dot.value = 1;
      return;
    }
    band.value = withTiming(1, { duration: plan.bandMs, ...SOFT });
    line.value = withDelay(plan.lineDelayMs, withTiming(1, { duration: plan.lineMs, ...OUT }));
    dot.value = withDelay(plan.dotDelayMs, withTiming(1, { duration: plan.dotMs, ...OUT }));
  }, [ready, reducedMotion, band, line, dot]);

  const bandProps = useAnimatedProps(() => ({ fillOpacity: BAND_OPACITY * band.value }));
  const lineProps = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - line.value) }));
  const startProps = useAnimatedProps(() => ({ opacity: band.value }));
  // Pops slightly past full size, settles at END_R.
  const endProps = useAnimatedProps(() => {
    const k = dot.value;
    return { r: END_R * (k < 0.7 ? k / 0.7 * 1.15 : 1.15 - ((k - 0.7) / 0.3) * 0.15), opacity: k > 0 ? 1 : 0 };
  });
  const endLabelProps = useAnimatedProps(() => ({ opacity: dot.value }));

  const start = m?.todayDot ?? null;
  const end = m?.expectedLast ?? null;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      onLayout={onLayout}
      style={{ width: "100%", height }}
    >
      {m ? (
        <Svg width={m.width} height={m.height}>
          {m.band ? <APath d={m.band} fill={color.primaryFixed} animatedProps={bandProps} /> : null}
          {m.expected ? (
            <APath
              d={m.expected}
              stroke={color.primaryFixed}
              strokeWidth={LINE_W}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={[len, len]}
              fill="none"
              animatedProps={lineProps}
            />
          ) : null}
          {start ? (
            <>
              <ACircle cx={start.x} cy={start.y} r={START_R} fill={color.onSurface} animatedProps={startProps} />
              <AnimatedLabel x={start.x} y={Math.max(12, start.y - LABEL_RISE)} anchor="middle" tint={color.onSurfaceVariant} bold={false} props={startProps}>
                {startLabel}
              </AnimatedLabel>
            </>
          ) : null}
          {end ? (
            <>
              <ACircle
                cx={end.x}
                cy={end.y}
                fill={color.surfaceContainerLow}
                stroke={color.primaryFixed}
                strokeWidth={2.5}
                animatedProps={endProps}
              />
              {endLabel ? (
                <AnimatedLabel x={end.x + END_R} y={Math.max(12, end.y - END_LABEL_RISE)} anchor="end" tint={color.primaryFixed} bold props={endLabelProps}>
                  {endLabel}
                </AnimatedLabel>
              ) : null}
            </>
          ) : null}
          {m.xLabels.map((l) => (
            <SvgText
              key={`x${l.text}${l.x}`}
              x={l.x}
              y={l.y}
              textAnchor="middle"
              fill={color.outline}
              fontFamily={font.labelBold}
              fontSize={type.labelCaps.size}
              letterSpacing={type.labelCaps.size * type.labelCaps.tracking}
            >
              {l.text}
            </SvgText>
          ))}
        </Svg>
      ) : null}
    </View>
  );
};

const AText = Animated.createAnimatedComponent(SvgText);

type LabelProps = {
  readonly x: number;
  readonly y: number;
  readonly anchor: "middle" | "end";
  readonly tint: string;
  readonly bold: boolean;
  readonly props: ReturnType<typeof useAnimatedProps>;
  readonly children: string;
};

const AnimatedLabel = ({ x, y, anchor, tint, bold, props, children }: LabelProps) => (
  <AText
    x={x}
    y={y}
    textAnchor={anchor}
    fill={tint}
    fontFamily={bold ? font.labelBold : font.label}
    fontSize={type.labelMd.size}
    animatedProps={props}
  >
    {children}
  </AText>
);
