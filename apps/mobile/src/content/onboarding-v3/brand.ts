/**
 * Onboarding v3 brand + post-quiz copy (arch `onboarding-v3-volt.md` §2). AMI-197 owns this
 * file after AMI-194 (splash, welcome, generating, auth); week reveal rides with AMI-191.
 */
import type { GoalId } from "@/features/onboarding/types";

import type { ScreenCopy } from "./budget";

export const brandCopy = {
  splash: { bubble: "", options: { wordmark: "MIRRA" } },
  welcome: { bubble: "Hi, I'm Volt. Your coach.", buttons: ["Let's go", "I have an account"] },
  generating: { bubble: "Building your week" },
  weekReveal: { bubble: "Your week is ready.", buttons: ["Looks good", "Edit answers"] },
  auth: { bubble: "Save your plan?", buttons: ["Continue with Apple", "Continue with Google"] },
} as const satisfies Record<string, ScreenCopy>;

/**
 * S11c live status (2–3 words) per goal, one per real job phase under "Building your week":
 * profile save, job queued, job running (ready keeps the last line).
 */
export const generatingStatus: Record<GoalId, readonly [string, string, string]> = {
  lose_fat: ["Setting your deficit", "Protecting muscle", "Matching cuisine"],
  build_muscle: ["Planning your surplus", "Stacking volume", "Matching cuisine"],
  recomp: ["Balancing fuel", "Shaping volume", "Matching cuisine"],
  performance: ["Loading main lifts", "Pacing progression", "Matching cuisine"],
  consistent: ["Placing your days", "Keeping it short", "Matching cuisine"],
};

/** Not counted by the word rule: a11y labels, card chrome, legal line (arch §0). */
export const brandChrome = {
  splash: { a11y: "Mirra" },
  generating: { progressLabel: "Plan progress" },
  auth: {
    back: "Go back",
    planEyebrow: "Your plan",
    planFallback: "Your plan",
    planDays: (n: number) => `${n} ${n === 1 ? "day" : "days"}`,
    legalLead: "By continuing you agree to ",
    terms: "Terms",
    legalMid: " and ",
    privacy: "Privacy",
  },
} as const;
