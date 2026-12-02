import Svg, { Path, Rect } from "react-native-svg";

/** s67 line icons Lucide lacks (2 pt round strokes, 24 grid). Colours come from tokens via props. */

type IconProps = { readonly color: string; readonly size?: number };

/** Bar rows (y, height) per level, copied from the s67 export (20×24 viewBox). */
const BARS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[17, 3]],
  2: [[17, 3], [13, 3]],
  3: [[17, 3], [13, 3], [9, 3]],
  4: [[17, 2.5], [13.5, 2.5], [10, 2.5], [6.5, 2.5]],
  5: [[17, 2.2], [14.2, 2.2], [11.4, 2.2], [8.6, 2.2], [5.8, 2.2]],
};

/** Upright battery with `level` (1–5) filled bars: the s67 energy tile icon. */
export const BatteryIcon = ({ color, level }: IconProps & { readonly level: number }) => (
  <Svg width={20} height={24} viewBox="0 0 20 24" fill="none">
    <Rect x={2} y={5} width={16} height={17} rx={3} stroke={color} strokeWidth={2} />
    <Path d="M7 2h6" stroke={color} strokeWidth={2} strokeLinecap="round" />
    {(BARS[level] ?? []).map(([y, h]) => (
      <Rect key={y} x={5} y={y} width={10} height={h} rx={1} fill={color} />
    ))}
  </Svg>
);

/** Small horizontal battery for the s68 energy status chip. */
export const BatteryChipIcon = ({ color, size = 14 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x={2} y={7} width={16} height={10} rx={2} stroke={color} strokeWidth={2} />
    <Path d="M22 11v2" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

const Line = ({ d, color, size = 14 }: IconProps & { readonly d: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d={d} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const LegsIcon = (p: IconProps) => <Line {...p} d="M7 4v16M17 4v16M7 14h10" />;
export const BackIcon = (p: IconProps) => <Line {...p} d="M12 2v20M17 5H7M17 19H7" />;
