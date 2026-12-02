import { StyleSheet } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { color } from "@/theme/tokens";

type ClipFeatherProps = {
  /** Slot size (pt). */
  readonly width: number;
  readonly height: number;
  /** Fade band per edge (pt); keep it outside the clip's content. */
  readonly band?: number;
  /** Canvas token the clip sits on (the feather fades into it). */
  readonly bg?: "surface";
};

const EDGES = [
  { id: "t", x1: 0, y1: 0, x2: 0, y2: 1 },
  { id: "b", x1: 0, y1: 1, x2: 0, y2: 0 },
  { id: "l", x1: 0, y1: 0, x2: 1, y2: 0 },
  { id: "r", x1: 1, y1: 0, x2: 0, y2: 0 },
] as const;

/**
 * Soft edges over a borderless brand clip (AMI-197). Android decodes the H.264 canvas a
 * shade off the RN `surface` fill, which drew a faint box around the slot; fading each
 * edge into the exact token hides it on every decoder. Decorative only.
 */
export const ClipFeather = ({ width, height, band = 36, bg = "surface" }: ClipFeatherProps) => {
  const fill = color[bg];
  return (
    <Svg
      width={width}
      height={height}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Defs>
        {EDGES.map((e) => (
          <LinearGradient key={e.id} id={`f${e.id}`} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2}>
            <Stop offset="0" stopColor={fill} stopOpacity={1} />
            <Stop offset="0.25" stopColor={fill} stopOpacity={1} />
            <Stop offset="1" stopColor={fill} stopOpacity={0} />
          </LinearGradient>
        ))}
      </Defs>
      <Rect x={0} y={0} width={width} height={band} fill="url(#ft)" />
      <Rect x={0} y={height - band} width={width} height={band} fill="url(#fb)" />
      <Rect x={0} y={0} width={band} height={height} fill="url(#fl)" />
      <Rect x={width - band} y={0} width={band} height={height} fill="url(#fr)" />
    </Svg>
  );
};
