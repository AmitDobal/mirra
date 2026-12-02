/** Pure timings + math for micro-motion (spec visual-first-r4 §5). No React Native imports. */
export const MICRO = {
  pressScale: 0.97,
  pressInMs: 80,
  pressOutMs: 140,
  fillMs: 500,
  countUpMs: 600,
  digitRollMs: 250,
  digitRise: 8,
  checkPopFrom: 0.6,
  checkPopPeak: 1.08,
  checkPopMs: 320,
  selectFrom: 0.94,
} as const;

/** Clamp to 0..100; NaN and non-finite become 0. */
export const clampPct = (pct: number): number =>
  Number.isFinite(pct) ? Math.max(0, Math.min(100, pct)) : 0;

/** Integer shown while counting up; progress 1 is always exactly `to`. */
export const countUpValue = (from: number, to: number, progress: number): number => {
  // Called on the UI thread by useCountUp's reaction: a non-worklet call there is fatal (SIGABRT).
  "worklet";
  return progress >= 1 ? to : Math.round(from + (to - from) * Math.max(0, progress));
};
