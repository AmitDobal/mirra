import { memo, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import Svg, { Line } from "react-native-svg";

import { color, font, radius } from "@/theme/tokens";

import { useSnapScroll } from "./use-snap-scroll";
import { rulerClamp, rulerTicks, rulerWidth, type RulerSpec } from "./you-models";

const H = 96;
const BASE = H - 12;
const LABEL_TOP = 26;
const LABEL_W = 48;
/** Scale labels closer than this to the centre would collide with the lime value label. */
const CLEAR = 30;

/** Stitch: inch rulers (with sub ticks) use 40 / 16 pt marks, unit rulers 24 / 12 pt. */
const tickHeight = (spec: RulerSpec, major: boolean): number =>
  spec.sub > 0 ? (major ? 40 : 16) : major ? 24 : 12;

type Props = {
  readonly spec: RulerSpec;
  /** Current value in ruler units (inches, cm, lb, kg). */
  readonly value: number;
  readonly label: (v: number) => string;
  readonly onChange: (v: number) => void;
};

/**
 * Stitch s05e/s05f/s06e horizontal ruler: 96 pt surface-low card, ticks every value (tall +
 * label on the major ones), fixed lime needle + value label at the centre. Snap scroll on the
 * UI thread; JS only hears whole-value changes. Remount (key) when the unit changes.
 */
export const Ruler = ({ spec, value, label, onChange }: Props) => {
  const [width, setWidth] = useState(0);
  const v = rulerClamp(spec, value);
  const snap = useSnapScroll({
    horizontal: true,
    step: spec.stepPx,
    count: spec.max - spec.min + 1,
    index: v - spec.min,
    onIndex: (i) => onChange(spec.min + i),
  });

  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={styles.card}
    >
      {width > 0 ? (
        <Animated.ScrollView
          ref={snap.ref}
          horizontal
          onScroll={snap.onScroll}
          scrollEventThrottle={16}
          onContentSizeChange={snap.onContentSizeChange}
          snapToInterval={spec.stepPx}
          decelerationRate="fast"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: width / 2 }}
        >
          <Scale spec={spec} value={v} label={label} />
        </Animated.ScrollView>
      ) : null}
      <View pointerEvents="none" style={styles.needle}>
        <View style={styles.tri} />
        <Text style={styles.centerLabel}>{label(v)}</Text>
        <View style={styles.line} />
      </View>
    </View>
  );
};

const Scale = memo(function Scale({
  spec,
  value,
  label,
}: {
  readonly spec: RulerSpec;
  readonly value: number;
  readonly label: (v: number) => string;
}) {
  const ticks = useMemo(() => rulerTicks(spec), [spec]);
  const w = rulerWidth(spec);
  return (
    <View style={{ width: w, height: H }}>
      <Ticks spec={spec} />
      {ticks.map((t) =>
        t.label !== null && Math.abs(t.label - value) * spec.stepPx >= CLEAR ? (
          <Text key={`l${t.x}`} style={[styles.label, { left: t.x - LABEL_W / 2 }]}>
            {label(t.label)}
          </Text>
        ) : null,
      )}
    </View>
  );
});

/** Tick marks depend on the spec only, so value changes never redraw them. */
const Ticks = memo(function Ticks({ spec }: { readonly spec: RulerSpec }) {
  const ticks = useMemo(() => rulerTicks(spec), [spec]);
  return (
    <Svg width={rulerWidth(spec) + 2} height={H} style={styles.svg}>
      {ticks.map((t) => (
        <Line
          key={t.x}
          x1={t.x + 1}
          x2={t.x + 1}
          y1={BASE}
          y2={BASE - tickHeight(spec, t.major)}
          stroke={t.major ? color.outline : color.outlineVariant}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      ))}
    </Svg>
  );
});

const styles = StyleSheet.create({
  card: {
    height: H,
    overflow: "hidden",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  svg: { position: "absolute", left: -1, top: 0 },
  label: {
    position: "absolute",
    top: LABEL_TOP,
    width: LABEL_W,
    textAlign: "center",
    fontFamily: font.label,
    fontSize: 11,
    lineHeight: 14,
    color: color.outline,
  },
  needle: { position: "absolute", top: 6, bottom: 8, left: 0, right: 0, alignItems: "center" },
  tri: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 6,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: color.primaryFixed,
  },
  centerLabel: {
    position: "absolute",
    top: LABEL_TOP - 6,
    width: LABEL_W + 16,
    textAlign: "center",
    fontFamily: font.labelBold,
    fontSize: 11,
    lineHeight: 14,
    color: color.primaryFixed,
  },
  line: { marginTop: 32, flex: 1, width: 3, borderRadius: radius.full, backgroundColor: color.primaryFixed },
});
