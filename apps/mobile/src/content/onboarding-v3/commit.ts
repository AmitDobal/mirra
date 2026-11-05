/**
 * S43c timeline + commit copy with Volt (arch `onboarding-v3-volt.md` §6). AMI-191 owns this
 * file after AMI-194. Commit lines stay ≤7 words.
 */
import type { GoalId } from "@/features/onboarding/types";

import type { ScreenCopy } from "./budget";

export type TimelineBubbleMode = "eta" | "horizon" | "hold" | "milestones" | "consistency";

export const timelineBubble = {
  eta: (date: string) => `${date}. Here's the path.`,
  horizon: "Here's the path.",
  hold: "Same scale. New shape.",
  milestones: "Strength climbs first.",
  consistency: "Show up. I'll keep count.",
} as const;

export const commitLine: Record<GoalId, (n: number) => string> = {
  lose_fat: (n) => `${n} workouts a week. Log my meals.`,
  build_muscle: (n) => `${n} workouts a week. Hit my protein.`,
  recomp: (n) => `${n} workouts a week.`,
  performance: (n) => `${n} workouts a week. Log every set.`,
  consistent: (n) => `Show up ${n} days this week.`,
};

export const commitButtons = ["Hold to commit", "Not now"] as const;

/** Every timeline screen variant, filled with samples (word audit). */
export const commitScreensForAudit = (): Record<string, ScreenCopy> => {
  const out: Record<string, ScreenCopy> = {};
  const bubbles: Record<TimelineBubbleMode, string> = {
    eta: timelineBubble.eta("Feb 25"),
    horizon: timelineBubble.horizon,
    hold: timelineBubble.hold,
    milestones: timelineBubble.milestones,
    consistency: timelineBubble.consistency,
  };
  for (const goal of Object.keys(commitLine) as GoalId[]) {
    for (const mode of TIMELINE_MODES[goal]) {
      out[`timeline.${goal}.${mode}`] = {
        bubble: bubbles[mode],
        helpers: [commitLine[goal](4)],
        buttons: [...commitButtons],
      };
    }
  }
  return out;
};

/** Timeline modes each goal can land on (S43b): weight goals date or horizon, etc. */
export const TIMELINE_MODES: Record<GoalId, readonly TimelineBubbleMode[]> = {
  lose_fat: ["eta", "horizon"],
  build_muscle: ["eta", "horizon"],
  recomp: ["hold", "horizon"],
  performance: ["milestones", "horizon"],
  consistent: ["consistency"],
};
