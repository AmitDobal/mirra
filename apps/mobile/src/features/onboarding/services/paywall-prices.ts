import type { IntroOffer, Offering, PurchasablePackage } from "@/lib/purchases/types";

/**
 * AMI-218 + AMI-214: paywall plans come from the RevenueCat current offering (App Store
 * localized price, intro offer, numeric price). Trial and discount copy is derived from that
 * data; the Stitch copy values are used only when offerings fail or hold no real price.
 * Pure (no RN imports) so it tests in Node.
 */
export type PaywallPlanId = "annual" | "monthly";

export type TrialLength = { readonly count: number; readonly unit: "day" | "month" };

export type PaywallPlanCopy = {
  readonly annualPrice: string;
  readonly annualPriceValue: number;
  readonly annualPerMonth: string;
  readonly monthlyPrice: string;
  readonly monthlyPriceValue: number;
  /** Trial the fallback annual card claims (runbook: annual has a 1-week free intro). */
  readonly fallbackTrialDays: number;
};

export type PaywallLabelCopy = {
  readonly bestPct: string;
  readonly trialDayFree: string;
  readonly trialDaysFree: string;
  readonly trialMonthFree: string;
  readonly trialMonthsFree: string;
  readonly trialCtaDay: string;
  readonly trialCtaMonth: string;
  readonly subscribe: string;
  readonly perMonth: string;
};

export type PaywallPlanView = {
  readonly packageId: string;
  readonly price: string;
  /** Per-month equivalent ("$6.67"), annual only. */
  readonly perMonth: string | null;
  /** Free trial length, or null when the plan has no free intro offer. */
  readonly trial: TrialLength | null;
  /** False when the store offering loaded but this plan is missing: the card is hidden. */
  readonly available: boolean;
  readonly fromStore: boolean;
};

export type PaywallPlans = {
  readonly annual: PaywallPlanView;
  readonly monthly: PaywallPlanView;
  /** Annual saving vs 12 × monthly, rounded down. Null when it cannot be computed honestly. */
  readonly discountPct: number | null;
};

const isAnnual = (p: PurchasablePackage) => p.packageType === "ANNUAL" || /annual|year/i.test(p.identifier);
const isMonthly = (p: PurchasablePackage) => p.packageType === "MONTHLY" || /month/i.test(p.identifier);

/** A real store price (the stub ships "—"). */
const realPrice = (s: string | undefined | null): s is string => !!s && /\d/.test(s);

/** Free intro offer → trial length. Paid intro offers and unknown units are not a "free trial". */
export const trialFromIntro = (intro: IntroOffer | undefined): TrialLength | null => {
  if (!intro || intro.price !== 0) return null;
  const n = Math.max(1, Math.round(intro.periodNumberOfUnits)) * Math.max(1, Math.round(intro.cycles || 1));
  switch (intro.periodUnit.toUpperCase()) {
    case "DAY":
      return { count: n, unit: "day" };
    case "WEEK":
      return { count: n * 7, unit: "day" };
    case "MONTH":
      return { count: n, unit: "month" };
    case "YEAR":
      return { count: n * 12, unit: "month" };
    default:
      return null;
  }
};

/** Saving of annual vs paying monthly for a year, floored so the badge never over-claims. */
export const annualDiscountPct = (annual: number | undefined, monthly: number | undefined): number | null => {
  if (!annual || !monthly || !Number.isFinite(annual) || !Number.isFinite(monthly)) return null;
  if (annual <= 0 || monthly <= 0) return null;
  const pct = Math.floor((1 - annual / (monthly * 12)) * 100 + 1e-9);
  return pct >= 1 && pct < 100 ? pct : null;
};

const storePlan = (pkg: PurchasablePackage, priceString: string, perMonth: boolean): PaywallPlanView => ({
  packageId: pkg.identifier,
  price: priceString,
  perMonth: perMonth && realPrice(pkg.pricePerMonthString) ? pkg.pricePerMonthString : null,
  trial: trialFromIntro(pkg.introOffer),
  available: true,
  fromStore: true,
});

const missingPlan = (packageId: string, price: string): PaywallPlanView => ({
  packageId,
  price,
  perMonth: null,
  trial: null,
  available: false,
  fromStore: false,
});

export const resolvePaywallPlans = (offerings: readonly Offering[], copy: PaywallPlanCopy): PaywallPlans => {
  const packages = offerings[0]?.packages ?? [];
  const annualPkg = packages.find(isAnnual);
  const monthlyPkg = packages.find(isMonthly);
  const annualPrice = annualPkg && realPrice(annualPkg.priceString) ? annualPkg.priceString : null;
  const monthlyPrice = monthlyPkg && realPrice(monthlyPkg.priceString) ? monthlyPkg.priceString : null;

  // Offerings failed / empty / stub: show the copy plans so the screen still reads (purchase
  // re-fetches the offering and fails cleanly with `product_unavailable` if it is really gone).
  if (!annualPrice && !monthlyPrice) {
    return {
      annual: {
        packageId: annualPkg?.identifier ?? "$rc_annual",
        price: copy.annualPrice,
        perMonth: copy.annualPerMonth,
        trial: { count: copy.fallbackTrialDays, unit: "day" },
        available: true,
        fromStore: false,
      },
      monthly: {
        packageId: monthlyPkg?.identifier ?? "$rc_monthly",
        price: copy.monthlyPrice,
        perMonth: null,
        trial: null,
        available: true,
        fromStore: false,
      },
      discountPct: annualDiscountPct(copy.annualPriceValue, copy.monthlyPriceValue),
    };
  }

  // Store mode: never show a copy price next to a store price. A missing plan is hidden.
  return {
    annual:
      annualPkg && annualPrice ? storePlan(annualPkg, annualPrice, true) : missingPlan("$rc_annual", copy.annualPrice),
    monthly:
      monthlyPkg && monthlyPrice
        ? storePlan(monthlyPkg, monthlyPrice, false)
        : missingPlan("$rc_monthly", copy.monthlyPrice),
    discountPct: annualPrice && monthlyPrice ? annualDiscountPct(annualPkg?.price, monthlyPkg?.price) : null,
  };
};

/** The plan the CTA buys: the selection, unless that card is hidden. */
export const effectivePlan = (plans: PaywallPlans, selected: PaywallPlanId): PaywallPlanId => {
  if (plans[selected].available) return selected;
  return selected === "annual" ? "monthly" : "annual";
};

/** Function replacer: a price like "$6.67" must never be read as a `$n` replacement pattern. */
const fill = (template: string, n: number | string) => template.replace(/\{\w+\}/, () => String(n));

export const trialNote = (t: TrialLength | null, copy: PaywallLabelCopy): string | null => {
  if (!t) return null;
  if (t.unit === "day") return t.count === 1 ? copy.trialDayFree : fill(copy.trialDaysFree, t.count);
  return t.count === 1 ? copy.trialMonthFree : fill(copy.trialMonthsFree, t.count);
};

export type PaywallLabels = {
  readonly plan: PaywallPlanId;
  readonly annualNote: string | null;
  readonly monthlyNote: string | null;
  readonly annualPerMonth: string | null;
  readonly badge: string | null;
  readonly cta: string;
};

/** Every price-dependent string on s72, from the resolved plans. */
export const paywallLabels = (
  plans: PaywallPlans,
  selected: PaywallPlanId,
  copy: PaywallLabelCopy,
): PaywallLabels => {
  const plan = effectivePlan(plans, selected);
  const trial = plans[plan].trial;
  const bothShown = plans.annual.available && plans.monthly.available;
  return {
    plan,
    annualNote: trialNote(plans.annual.trial, copy),
    monthlyNote: trialNote(plans.monthly.trial, copy),
    annualPerMonth: plans.annual.perMonth ? fill(copy.perMonth, plans.annual.perMonth) : null,
    badge: bothShown && plans.discountPct ? fill(copy.bestPct, plans.discountPct) : null,
    cta: !trial ? copy.subscribe : fill(trial.unit === "day" ? copy.trialCtaDay : copy.trialCtaMonth, trial.count),
  };
};
