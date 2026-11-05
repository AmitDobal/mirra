/**
 * S01b / S02d / S11b strings not already in `onboarding.ts` or `onboarding-flow.ts` (AMI-190).
 * Goal-specific S11b status lines live in `onboarding-flow.ts` (`generatingStatusLines`).
 */
export const onboardingMotionCopy = {
  splash: {
    /** The wordmark is baked into the `splash-sting` clip; this is its spoken label. */
    a11y: "Mirra",
  },
  generating: {
    kicker: "BUILDING YOUR WEEK",
    title: "Building your week…",
    step: (n: number, total: number) => `STEP ${n} OF ${total}`,
    percent: (n: number) => `${n}%`,
    lift: "LIFT",
    rest: "REST",
    minutes: (n: number) => `${n} min sessions`,
    /** Joiner between equipment labels (S11b: "Full gym · Dumbbells"). */
    joiner: " · ",
    more: (n: number) => `+${n}`,
    noEquipment: "Bodyweight",
  },
} as const;
