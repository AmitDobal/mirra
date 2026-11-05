/**
 * Typed view of the one Volt spec, `motion/volt/volt-spec.json` (validated by
 * `scripts/motion/volt-spec.mjs`, also exported to the HyperFrames rig as
 * `motion/_shared/volt-spec.js`). No numbers live here: edit the JSON, never this file.
 * Data only, no runtime imports, so plain Node tests can load it.
 */
import raw from "../../../../../motion/volt/volt-spec.json";

/** One key: [time s, value, ease name?]. The ease shapes the segment that ends at this key. */
export type VoltKey = readonly [number, number, string?];
export type VoltTracks = Readonly<Record<string, readonly VoltKey[]>>;

export type VoltClipSpec = {
  readonly duration: number;
  readonly loop: boolean;
  readonly tracks: VoltTracks;
  readonly procedural?: { readonly dots?: { readonly period: number; readonly stagger: number } };
};

/** A spec colour: `rn` is the `theme/tokens` `color` key, `css` the kinetic.css name. */
export type VoltColor = { readonly css: string; readonly rn: string; readonly mix?: number };

export type VoltColorName =
  | "body"
  | "bodyLow"
  | "bodyHigh"
  | "eye"
  | "glow"
  | "accent"
  | "shadow"
  | "spark"
  | "slot";

type Ring = { cy: number; r: number; stroke: number; startDeg: number; alpha?: number; dir?: number };

export type VoltGeometry = {
  readonly box: { w: number; h: number };
  readonly body: { cx: number; baseY: number; w: number; h: number; rTop: number; rBottom: number };
  readonly bodyShade: { highStop: number; midStop: number; lowStop: number; lowAlpha: number };
  readonly eyes: {
    gap: number;
    y: number;
    w: number;
    h: number;
    r: number;
    closedScale: number;
    lookMaxX: number;
    lookMaxY: number;
  };
  readonly happyEye: { halfW: number; rise: number; stroke: number };
  readonly focusEye: { outer: number; inner: number };
  /** stops: [offset from the lit edge, colour name, alpha x rim.alpha]. */
  readonly rim: { alpha: number; reach: number; stops: readonly (readonly [number, VoltColorName, number])[] };
  readonly glow: { cy: number; r: number; alpha: number };
  readonly floorGlow: { dy: number; rx: number; ry: number; alpha: number };
  readonly shadow: { dy: number; rx: number; ry: number; alpha: number; hopShrink: number; hopFade: number };
  readonly ring: Ring;
  readonly ring2: Ring;
  readonly dots: {
    points: readonly (readonly [number, number])[];
    r: number;
    minAlpha: number;
    minScale: number;
    maxScale: number;
  };
  readonly arrow: { x: number; y: number; len: number; head: number; stroke: number; slideIn: number; push: number };
  readonly pulse: { stroke: number; scaleTo: number };
  readonly shock: { dy: number; halfFrom: number; halfTo: number; stroke: number };
};

export type VoltSpec = {
  readonly name: string;
  readonly version: number;
  readonly limits: { scaleMin: number; scaleMax: number; hopMax: number; tiltMax: number };
  readonly colors: Readonly<Record<VoltColorName, VoltColor>>;
  readonly geometry: VoltGeometry;
  readonly rest: Readonly<Record<string, number>>;
  readonly eases: Readonly<Record<string, readonly [number, number, number, number]>>;
  readonly defaultEase: string;
  readonly states: Readonly<Record<string, VoltClipSpec>>;
};

export const VOLT_SPEC = raw as unknown as VoltSpec;
