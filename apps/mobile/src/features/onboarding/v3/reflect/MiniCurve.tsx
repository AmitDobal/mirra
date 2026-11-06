import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";

import { color, radius, space } from "@/theme/tokens";

const H = 120;
const PAD = 20;

/**
 * Stitch s06r echo: 120 pt card with the projected weight curve (ease-out from today to the
 * goal) or, for hold, a flat line inside its ±band. Decorative; the line above carries the data.
 */
export const MiniCurve = ({ direction }: { readonly direction: "down" | "up" | "hold" }) => {
  const w = Math.min(350, useWindowDimensions().width - space.margin * 2);
  const x0 = PAD;
  const x1 = Math.max(PAD, w - PAD);
  const top = PAD + 4;
  const bottom = H - PAD - 4;
  const [y0, y1] = direction === "up" ? [bottom, top] : [top, bottom];
  const mid = (top + bottom) / 2;
  const d =
    direction === "hold"
      ? `M ${x0} ${mid} L ${x1} ${mid}`
      : `M ${x0} ${y0} C ${x0 + (x1 - x0) * 0.35} ${y1 + (y0 - y1) * 0.15}, ${x0 + (x1 - x0) * 0.6} ${y1}, ${x1} ${y1}`;
  const endY = direction === "hold" ? mid : y1;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.card, { width: w }]}
    >
      <Svg width={w} height={H}>
        {direction === "hold" ? (
          <Rect x={x0} y={mid - 14} width={x1 - x0} height={28} rx={14} fill={color.secondary} fillOpacity={0.15} />
        ) : null}
        <Path d={d} stroke={color.primaryFixed} strokeWidth={3} strokeLinecap="round" fill="none" />
        <Circle
          cx={x0}
          cy={direction === "hold" ? mid : y0}
          r={5}
          fill={color.surfaceContainerLow}
          stroke={color.outline}
          strokeWidth={2}
        />
        <Circle cx={x1} cy={endY} r={6} fill={color.primaryFixed} />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    height: H,
    overflow: "hidden",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
});
