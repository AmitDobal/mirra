import assert from "node:assert/strict";
import { test } from "node:test";

import type { Offering, PurchasablePackage, TrialEligibilityMap } from "../../../lib/purchases/types.ts";
import { fillAll, paywallLegal } from "./paywall-legal.ts";
import { paywallLabels, resolvePaywallPlans, showsTrial } from "./paywall-prices.ts";

/** AMI-220: trial copy + legal line follow the selected plan and this Apple ID's eligibility. */
const copy = {
  annualPrice: "$79.99",
  annualPriceValue: 79.99,
  annualPerMonth: "$6.67",
  monthlyPrice: "$12.99",
  monthlyPriceValue: 12.99,
  fallbackTrialDays: 7,
  bestPct: "Best value · {pct}% off",
  trialDayFree: "1 day free",
  trialDaysFree: "{n} days free",
  trialMonthFree: "1 month free",
  trialMonthsFree: "{n} months free",
  trialCtaDay: "Start {n}-day free trial",
  trialCtaMonth: "Start {n}-month free trial",
  subscribe: "Subscribe",
  perMonth: "{perMonth}/mo",
  legalTrial: "Free for {trial}, then {price} per {period}. Auto-renews until cancelled. Cancel in Apple ID settings at least 24 hours before the trial ends. See Terms and Privacy.",
  legalPaid: "{price} per {period}. Auto-renews until cancelled. Cancel in Apple ID settings at least 24 hours before renewal. See Terms and Privacy.",
  trialForDay: "1 day",
  trialForDays: "{n} days",
  trialForMonth: "1 month",
  trialForMonths: "{n} months",
  periodYear: "year",
  periodMonth: "month",
};

const annual: PurchasablePackage = {
  identifier: "$rc_annual",
  productIdentifier: "mirra_pro_annual",
  packageType: "ANNUAL",
  priceString: "$79.99",
  price: 79.99,
  pricePerMonthString: "$6.67",
  introOffer: { price: 0, periodUnit: "WEEK", periodNumberOfUnits: 1, cycles: 1 },
};
const monthly: PurchasablePackage = {
  identifier: "$rc_monthly",
  productIdentifier: "mirra_pro_monthly",
  packageType: "MONTHLY",
  priceString: "$12.99",
  price: 12.99,
};
const store: Offering[] = [{ identifier: "default", packages: [annual, monthly] }];
const plans = resolvePaywallPlans(store, copy);
const elig = (annualStatus: string): TrialEligibilityMap =>
  ({ mirra_pro_annual: annualStatus, mirra_pro_monthly: "no_intro_offer" }) as TrialEligibilityMap;

const TRIAL_LEGAL =
  "Free for 7 days, then $79.99 per year. Auto-renews until cancelled. Cancel in Apple ID settings at least 24 hours before the trial ends. See Terms and Privacy.";
const ANNUAL_PAID = "$79.99 per year. Auto-renews until cancelled. Cancel in Apple ID settings at least 24 hours before renewal. See Terms and Privacy.";
const MONTHLY_PAID = "$12.99 per month. Auto-renews until cancelled. Cancel in Apple ID settings at least 24 hours before renewal. See Terms and Privacy.";

const noTrialWords = (l: ReturnType<typeof paywallLabels>) => {
  for (const s of [l.cta, l.annualNote ?? "", l.monthlyNote ?? "", l.legal]) {
    assert.doesNotMatch(s, /free|trial/i, s);
  }
};

test("eligible + annual: trial CTA, trial note, trial legal line", () => {
  const l = paywallLabels(plans, "annual", copy, elig("eligible"));
  assert.equal(l.cta, "Start 7-day free trial");
  assert.equal(l.annualNote, "7 days free");
  assert.equal(l.legal, TRIAL_LEGAL);
});

test("ineligible (lapsed subscriber) + annual: Subscribe, no trial anywhere, paid annual legal", () => {
  const l = paywallLabels(plans, "annual", copy, elig("ineligible"));
  assert.equal(l.cta, "Subscribe");
  assert.equal(l.legal, ANNUAL_PAID);
  noTrialWords(l);
});

test("RevenueCat unknown → treated as not eligible (RC guidance: show non-intro price)", () => {
  const l = paywallLabels(plans, "annual", copy, elig("unknown"));
  assert.equal(l.cta, "Subscribe");
  noTrialWords(l);
});

test("no answer yet / timeout / error / stub (empty map) → no trial claim", () => {
  noTrialWords(paywallLabels(plans, "annual", copy, {}));
  noTrialWords(paywallLabels(plans, "annual", copy));
});

test("store says no intro offer even though the package lists one → no trial claim", () => {
  noTrialWords(paywallLabels(plans, "annual", copy, elig("no_intro_offer")));
});

test("eligible + monthly selected: Subscribe, monthly legal, annual card keeps its trial note", () => {
  const l = paywallLabels(plans, "monthly", copy, elig("eligible"));
  assert.equal(l.plan, "monthly");
  assert.equal(l.cta, "Subscribe");
  assert.equal(l.legal, MONTHLY_PAID);
  assert.equal(l.annualNote, "7 days free");
  assert.equal(l.monthlyNote, null);
});

test("switching plans flips CTA and legal line both ways", () => {
  const e = elig("eligible");
  const seq = (["annual", "monthly", "annual"] as const).map((p) => paywallLabels(plans, p, copy, e));
  assert.deepEqual(
    seq.map((l) => [l.cta, l.legal]),
    [
      ["Start 7-day free trial", TRIAL_LEGAL],
      ["Subscribe", MONTHLY_PAID],
      ["Start 7-day free trial", TRIAL_LEGAL],
    ],
  );
});

test("eligibility keyed by another product id never unlocks trial copy", () => {
  noTrialWords(paywallLabels(plans, "annual", copy, { other_product: "eligible" }));
});

test("Expo Go stub offering (no real prices) → copy fallback, no trial claim, fallback price in legal", () => {
  const stub = resolvePaywallPlans(
    [{ identifier: "default", packages: [{ identifier: "$rc_weekly", productIdentifier: "mirra_pro_weekly", priceString: "—" }] }],
    copy,
  );
  const l = paywallLabels(stub, "annual", copy, { mirra_pro_weekly: "unknown" });
  assert.equal(l.legal, ANNUAL_PAID);
  noTrialWords(l);
  assert.equal(paywallLabels(stub, "monthly", copy).legal, MONTHLY_PAID);
});

test("showsTrial: hidden plan or missing product id never shows a trial", () => {
  assert.equal(showsTrial({ ...plans.annual, available: false }, elig("eligible")), null);
  assert.equal(showsTrial({ ...plans.annual, productId: null }, elig("eligible")), null);
  assert.deepEqual(showsTrial(plans.annual, elig("eligible")), { count: 7, unit: "day" });
});

test("legal line: localized price inserted literally, multi-month trial", () => {
  assert.equal(
    paywallLegal("annual", "$&1", { count: 3, unit: "month" }, copy).slice(0, 38),
    "Free for 3 months, then $&1 per year. ",
  );
  assert.equal(fillAll("{a} {b} {missing}", { a: "x", b: 2 }), "x 2 {missing}");
});
