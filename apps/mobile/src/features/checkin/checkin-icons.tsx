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
