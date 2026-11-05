/**
 * Give-back copy R0..R5 (arch `onboarding-v3-volt.md` §3). The big line is a number or an
 * echo of the user's answers (not counted); the small line is counted. Never an invented
 * stat. AMI-195 owns rhythm/burn/target/look, AMI-196 week/fuel after AMI-194.
 */
import type { ReflectCopy } from "./budget";

export const reflectCopy = {
  rhythm: {
    big: (days: number) => `${days} days`,
    line: "a week to start. Tweak anytime.",
  },
  burn: {
    big: (kcal: string) => `${kcal} kcal`,
    line: "Your body burns this at rest.",
  },
  target: {
    line: (delta: string, pace: string) => `Projected for ${delta}, ${pace} pace.`,
    hold: { big: (band: string) => `±${band}`, line: "Same scale. New shape." },
    skipped: { big: "Steady", line: "No number. We'll watch the trend." },
    pace: { steady: "steady", aggressive: "faster" },
  },
  look: {
    line: "Extra volume goes here.",
    none: { big: "Balanced", line: "Every muscle." },
  },
  week: {
    big: (minutes: number) => `${minutes} min a week`,
    line: (workouts: number, minutes: number) => `${workouts} workouts, ${minutes} min each.`,
  },
  fuel: {
    line: (avoid: string) => `No ${avoid}. Noted.`,
    nothingAvoided: "Nothing off the menu.",
    none: { big: "Anything goes", line: "Everything's on the menu." },
  },
  /** Screen reader on: give-backs wait for a tap. */
  tapToContinue: "Tap to continue",
} as const;

/** Every counted give-back line, filled with sample values (for the word audit). */
export const reflectLinesForAudit = (): Record<string, ReflectCopy> => ({
  rhythm: { line: reflectCopy.rhythm.line },
  burn: { line: reflectCopy.burn.line },
  target: { line: reflectCopy.target.line("−13 lb", reflectCopy.target.pace.aggressive) },
  "target.hold": { line: reflectCopy.target.hold.line },
  "target.skipped": { line: reflectCopy.target.skipped.line },
  look: { line: reflectCopy.look.line },
  "look.none": { line: reflectCopy.look.none.line },
  week: { line: reflectCopy.week.line(4, 45) },
  fuel: { line: reflectCopy.fuel.line("peanuts, tree nuts") },
  "fuel.nothing": { line: reflectCopy.fuel.nothingAvoided },
  "fuel.none": { line: reflectCopy.fuel.none.line },
});
