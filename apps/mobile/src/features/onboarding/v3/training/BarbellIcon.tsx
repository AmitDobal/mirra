import Svg, { Line } from "react-native-svg";

type Props = { readonly size?: number; readonly color?: string; readonly strokeWidth?: number };

/** Horizontal barbell glyph (Stitch s07c); lucide has no barbell. Same props as a lucide icon. */
export const BarbellIcon = ({ size = 24, color, strokeWidth = 2 }: Props) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
    <Line x1="2" y1="12" x2="22" y2="12" />
    <Line x1="6" y1="7" x2="6" y2="17" />
    <Line x1="9" y1="8.5" x2="9" y2="15.5" />
    <Line x1="15" y1="8.5" x2="15" y2="15.5" />
    <Line x1="18" y1="7" x2="18" y2="17" />
  </Svg>
);
