/**
 * Round 5 motion tokens + pure math (spec: docs/02-design/r5-revamp.md §7).
 * No React Native imports: unit-tested in node. One easing family, four durations,
 * three springs. Transform and opacity only.
 */

/** Durations in ms. */
export const DUR = {
  /** Press in. */
  tap: 100,
  /** Press out, chip select, small state change. */
  quick: 160,
  /** Section entrance, sheet backdrop, pose swap half. */
  enter: 260,
  /** Sheet slide, progress fill, count-up. */
  settle: 420,
  /** Hero number count-up and the one long beat per screen. */
  long: 600,
} as const;

/** Cubic-bezier control points (use with `Easing.bezier(...)`). */
export const EASE = {
  /** Entrances and feedback. */
  out: [0.23, 1, 0.32, 1],
  /** On-screen moves. */
  inOut: [0.77, 0, 0.175, 1],
  /** Sheets and drawers. */
  drawer: [0.32, 0.72, 0, 1],
} as const;

/** Springs (Reanimated `withSpring` configs). */
export const SPRING = {
  /** Selection, chips, plan cards. No visible overshoot. */
  snappy: { damping: 18, stiffness: 260, mass: 1 },
  /** Volt pose settle, check pop. Small overshoot. */
  bouncy: { damping: 11, stiffness: 220, mass: 1 },
  /** Sheet drag release. */
  sheet: { damping: 26, stiffness: 240, mass: 1 },
} as const;

export const ENTER = {
  /** Rise distance in pt. */
  rise: 12,
  /** Delay between siblings. */
  staggerMs: 50,
  /** Items past this index appear with the last animated one (no long waits). */
  maxItems: 6,
} as const;

export const PRESS = { scale: 0.97, dimOpacity: 0.92 } as const;

/**
 * Delay for the nth entering sibling. Null = render in the end state
 * (reduced motion, or a negative / non-finite index).
 */
export const staggerDelay = (index: number, reduced: boolean): number | null => {
  if (reduced || !Number.isFinite(index) || index < 0) return null;
  return Math.min(Math.floor(index), ENTER.maxItems - 1) * ENTER.staggerMs;
};

/** Total time until a staggered group of `count` items has settled. */
export const staggerTotal = (count: number): number => {
  if (!Number.isFinite(count) || count <= 0) return 0;
  return (Math.min(Math.floor(count), ENTER.maxItems) - 1) * ENTER.staggerMs + DUR.enter;
};

/** 0..1 fill fraction from a value and its target. Bad input and zero targets give 0. */
export const fillFraction = (value: number, target: number): number => {
  "worklet";
  if (!Number.isFinite(value) || !Number.isFinite(target) || target <= 0) return 0;
  return Math.max(0, Math.min(1, value / target));
};

/** Volt squash and stretch (scale pairs keep the body volume roughly constant). */
export const VOLT_MOTION = {
  /** Idle breathing: scaleY swing and one full cycle. */
  breathe: { scaleY: 1.03, scaleX: 0.985, cycleMs: 2600 },
  /** Pose swap: squash down, swap image, stretch up, settle on `SPRING.bouncy`. */
  squash: { scaleX: 1.12, scaleY: 0.86, ms: 110 },
  stretch: { scaleX: 0.94, scaleY: 1.08, ms: 130 },
  /** Event bounce: hop height in pt, per 100 pt of Volt height. */
  hopPer100: 8,
  hopUpMs: 140,
} as const;

/** Hop height for a Volt drawn `size` pt tall. */
export const voltHop = (size: number): number =>
  Number.isFinite(size) && size > 0 ? Math.round((size / 100) * VOLT_MOTION.hopPer100) : 0;
