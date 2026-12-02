/**
 * S72 paywall v3 copy (AMI-214, spec `visual-first-r4.md` §4.18). Pure (no RN imports) so the
 * word-budget test can read it; `onboarding-checkout.ts` spreads it into `checkoutCopy.paywall`
 * next to the store-specific legal line.
 *
 * Prices here are only the fallback when RevenueCat offerings fail. Trial length and the
 * annual discount are derived from the offering (`paywall-prices.ts`), never typed in.
 */
export const paywallV3Copy = {
  badge: "Mirra Pro",
  restoreShort: "Restore",
  /** Spoken label for both Restore buttons. */
  restore: "Restore Purchases",
  closeLabel: "Close paywall",
  heroChip: "Live coach",
  heroTitle: "Your week,\nadaptive.",
  heroImageLabel: "Athlete training in a dark gym",
  /** Five benefit tiles: title + lime number chip. `1 tap` replaces `Sub-second` (honest claim). */
  benefits: [
    { id: "aiTrainer", title: "AI trainer", chip: "6 voices" },
    { id: "workouts", title: "Workouts", chip: "180+ moves" },
    { id: "mealSnap", title: "Meal snap", chip: "1 tap" },
    { id: "coachChat", title: "Coach chat", chip: "24/7" },
    { id: "rebuilds", title: "Week rebuilds", chip: "Zero guilt" },
  ],
  plansLabel: "Choose a plan",
  annual: "Annual",
  monthly: "Monthly",
  annualUnit: "/yr",
  monthlyUnit: "/mo",
  annualUnitSpoken: "per year",
  monthlyUnitSpoken: "per month",
  perMonth: "{perMonth}/mo",
  // Fallback plan values (runbook: mirra_pro_annual $79.99 + 1-week free intro, monthly $12.99).
  annualPrice: "$79.99",
  annualPriceValue: 79.99,
  annualPerMonth: "$6.67",
  monthlyPrice: "$12.99",
  monthlyPriceValue: 12.99,
  fallbackTrialDays: 7,
  /** `{pct}` = floor(1 − annual ÷ (12 × monthly)); hidden when it can't be computed. */
  bestPct: "Best value · {pct}% off",
  trialDayFree: "1 day free",
  trialDaysFree: "{n} days free",
  trialMonthFree: "1 month free",
  trialMonthsFree: "{n} months free",
  trialCtaDay: "Start {n}-day free trial",
  trialCtaMonth: "Start {n}-month free trial",
  /** CTA when the chosen plan has no free trial, or this Apple ID is not eligible (AMI-220). */
  subscribe: "Subscribe",
  /** Legal-line pieces (AMI-220, uncounted): trial length and billing period words. */
  trialForDay: "1 day",
  trialForDays: "{n} days",
  trialForMonth: "1 month",
  trialForMonths: "{n} months",
  periodYear: "year",
  periodMonth: "month",
  termsLink: "Terms",
  privacyLink: "Privacy",
  termsSpoken: "Terms of Use",
  privacySpoken: "Privacy Policy",
} as const;

const c = paywallV3Copy;

/**
 * Counted words on the first 844 pt of s72 (legal line excluded, spec §2), with the
 * runbook offering: 7-day annual trial, monthly without one, 48% annual saving.
 */
export const PAYWALL_COPY: readonly string[] = [
  c.badge,
  c.restoreShort,
  c.heroChip,
  c.heroTitle,
  ...c.benefits.flatMap((b) => [b.title, b.chip]),
  c.bestPct.replace("{pct}", "48"),
  c.annual,
  c.trialDaysFree.replace("{n}", "7"),
  c.monthly,
  c.trialCtaDay.replace("{n}", "7"),
  c.restoreShort,
  c.termsLink,
  c.privacyLink,
];
