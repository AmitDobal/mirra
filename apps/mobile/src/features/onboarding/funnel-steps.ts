/**
 * Onboarding stack order (pure; `_layout.tsx` registers screens in this order and a test
 * keeps them in sync). AMI-180 inserts S43 `timeline` between week-reveal and paywall/auth.
 * AMI-186: quiz visibility/order per user comes from `flow/flow-table.ts`; this list only
 * registers routes (incl. `strength-baseline`, shown for Get stronger + experience ≥ months).
 * AMI-194 (v3): split steps, give-backs at `reflect/[id]`, `body-stats` kept as a redirect to `sex`.
 */
export const ONBOARDING_SCREENS = [
  "splash",
  "welcome",
  "goal",
  "experience",
  "sex",
  "age",
  "height",
  "weight",
  "body-stats",
  "target",
  "pace",
  "physique",
  "focus",
  "strength-baseline",
  "equipment",
  "schedule",
  "session",
  "lifestyle",
  "cycle",
  "diet",
  "avoid",
  "cuisine",
  "trainer",
  "mirror",
  "reflect/[id]",
  "generating",
  "week-reveal",
  "timeline",
  "paywall",
  "auth",
] as const;

export type OnboardingScreen = (typeof ONBOARDING_SCREENS)[number];

/** Primary CTA of S12 week reveal → S43 (then auth / paywall via `handleWeekRevealStart`). */
export const AFTER_WEEK_REVEAL = "/(onboarding)/timeline" as const;
