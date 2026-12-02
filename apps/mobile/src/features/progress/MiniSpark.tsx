import Svg, { Polyline } from "react-native-svg";

import { color } from "@/theme/tokens";

type Props = {
  /** Oldest → newest; fewer than two points draws nothing. */
  readonly values: readonly number[];
  readonly width?: number;
  readonly height?: number;
};

const PAD = 2;

/** s55 weight tile: 40×16 lime polyline of the user's own weigh-ins (no axes, no labels). */
export const MiniSpark = ({ values, width = 40, height = 16 }: Props) => {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const step = (width - PAD * 2) / (values.length - 1);
  const points = values
    .map((v, i) => `${PAD + i * step},${PAD + (1 - (v - min) / span) * (height - PAD * 2)}`)
    .join(" ");
  return (
    <Svg width={width} height={height} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Polyline points={points} fill="none" stroke={color.primaryFixed} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
};
