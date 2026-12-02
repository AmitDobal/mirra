/**
 * Spec colour names -> theme tokens. The spec stores token names only (`rn` = `color` key);
 * mixes (body gradient) are computed from token values, never written as literals.
 */
import { color } from "@/theme/tokens";

import { type VoltColorName, VOLT_SPEC } from "./volt-spec";

type Flat = Record<string, unknown>;

/** Token value for a spec colour name; throws if the spec names a missing token. */
export const voltColor = (name: VoltColorName): string => {
  const key = VOLT_SPEC.colors[name].rn;
  const value = (color as Flat)[key];
  if (typeof value !== "string") throw new Error(`Volt colour ${name}: theme token "${key}" missing`);
  return value;
};

const rgb = (token: string): number[] => {
  const h = token.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};

/** a -> b by k as an `rgb()` string. */
export const mixColor = (a: string, b: string, k: number): string => {
  const x = rgb(a);
  const y = rgb(b);
  const c = x.map((v, i) => Math.round(v + (y[i] - v) * k));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};

const body = voltColor("body");
const high = voltColor("bodyHigh");
const shade = VOLT_SPEC.geometry.bodyShade;

/** Resolved palette for the SVG (computed once at module load). */
export const VOLT_PALETTE = {
  bodyTop: mixColor(body, high, VOLT_SPEC.colors.bodyHigh.mix ?? 0),
  bodyMid: body,
  bodyBottom: mixColor(body, voltColor("bodyLow"), shade.lowAlpha),
  body,
  high,
  eye: voltColor("eye"),
  glow: voltColor("glow"),
  accent: voltColor("accent"),
  shadow: voltColor("shadow"),
} as const;
