import assert from "node:assert/strict";
import { test } from "node:test";

import type { Offering, PurchasablePackage } from "../../../lib/purchases/types.ts";
import {
  annualDiscountPct,
  effectivePlan,
  paywallLabels,
  resolvePaywallPlans,
  trialFromIntro,
} from "./paywall-prices.ts";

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
};

const week = { price: 0, periodUnit: "WEEK", periodNumberOfUnits: 1, cycles: 1 };
const annual = (over: Partial<PurchasablePackage> = {}): PurchasablePackage => ({
  identifier: "$rc_annual",
  productIdentifier: "mirra_pro_annual",
  packageType: "ANNUAL",
  priceString: "$79.99",
  price: 79.99,
  pricePerMonthString: "$6.67",
  introOffer: week,
  ...over,
});
const monthly = (over: Partial<PurchasablePackage> = {}): PurchasablePackage => ({
  identifier: "$rc_monthly",
  productIdentifier: "mirra_pro_monthly",
  packageType: "MONTHLY",
  priceString: "$12.99",
  price: 12.99,
  ...over,
});
const offer = (...packages: PurchasablePackage[]): Offering[] => [{ identifier: "default", packages }];

test("runbook offering: store prices, 7-day annual trial, honest 48% saving (not 58%)", () => {
  const plans = resolvePaywallPlans(offer(annual(), monthly()), copy);
  const l = paywallLabels(plans, "annual", copy);
  assert.equal(plans.annual.price, "$79.99");
  assert.equal(l.annualNote, "7 days free");
  assert.equal(l.annualPerMonth, "$6.67/mo");
  assert.equal(l.monthlyNote, null);
  assert.equal(l.badge, "Best value · 48% off");
  assert.equal(l.cta, "Start 7-day free trial");
  assert.equal(plans.annual.packageId, "$rc_annual");
});

test("monthly has no intro offer → CTA never promises a trial", () => {
  const l = paywallLabels(resolvePaywallPlans(offer(annual(), monthly()), copy), "monthly", copy);
  assert.equal(l.plan, "monthly");
  assert.equal(l.cta, "Subscribe");
});

test("localized store prices win and the discount uses store numbers", () => {
  const plans = resolvePaywallPlans(
    offer(
      annual({ priceString: "€89,99", price: 89.99, pricePerMonthString: "€7,50" }),
      monthly({ priceString: "€14,99", price: 14.99 }),
    ),
    copy,
  );
  const l = paywallLabels(plans, "annual", copy);
  assert.equal(plans.annual.price, "€89,99");
  assert.equal(l.annualPerMonth, "€7,50/mo");
  assert.equal(l.badge, "Best value · 49% off");
});

test("offerings failed / empty → copy plans, copy trial, discount from copy numbers", () => {
  const plans = resolvePaywallPlans([], copy);
  const l = paywallLabels(plans, "annual", copy);
  assert.ok(!plans.annual.fromStore && plans.annual.available && plans.monthly.available);
  assert.equal(plans.annual.price, "$79.99");
  assert.equal(plans.monthly.packageId, "$rc_monthly");
  assert.equal(l.annualNote, "7 days free");
  assert.equal(l.badge, "Best value · 48% off");
  assert.equal(paywallLabels(plans, "monthly", copy).cta, "Subscribe");
});

test("Expo Go stub ('—' price, weekly only) → copy fallback", () => {
  const plans = resolvePaywallPlans(
    [{ identifier: "default", packages: [{ identifier: "$rc_weekly", productIdentifier: "w", priceString: "—" }] }],
    copy,
  );
  assert.equal(plans.annual.price, "$79.99");
  assert.ok(!plans.annual.fromStore);
});

test("only one package → the other card hides, no badge, CTA buys the shown plan", () => {
  const plans = resolvePaywallPlans(offer(annual()), copy);
  assert.equal(plans.monthly.available, false);
  const l = paywallLabels(plans, "monthly", copy);
  assert.equal(l.plan, "annual");
  assert.equal(l.badge, null);
  assert.equal(l.cta, "Start 7-day free trial");

  const onlyMonthly = resolvePaywallPlans(offer(monthly()), copy);
  assert.equal(onlyMonthly.annual.available, false);
  assert.equal(effectivePlan(onlyMonthly, "annual"), "monthly");
  assert.equal(paywallLabels(onlyMonthly, "annual", copy).cta, "Subscribe");
});

test("annual without an intro offer → no trial note, Subscribe CTA", () => {
  const l = paywallLabels(resolvePaywallPlans(offer(annual({ introOffer: undefined }), monthly()), copy), "annual", copy);
  assert.equal(l.annualNote, null);
  assert.equal(l.cta, "Subscribe");
});

test("paid intro offer is not a free trial", () => {
  assert.equal(trialFromIntro({ price: 0.99, periodUnit: "MONTH", periodNumberOfUnits: 1, cycles: 3 }), null);
});

test("trial lengths: days, weeks, months, singular, unknown unit", () => {
  assert.deepEqual(trialFromIntro({ price: 0, periodUnit: "DAY", periodNumberOfUnits: 3, cycles: 1 }), { count: 3, unit: "day" });
  assert.deepEqual(trialFromIntro({ ...week, periodNumberOfUnits: 2 }), { count: 14, unit: "day" });
  assert.equal(trialFromIntro({ price: 0, periodUnit: "LIFETIME", periodNumberOfUnits: 1, cycles: 1 }), null);
  const month = resolvePaywallPlans(offer(annual({ introOffer: { price: 0, periodUnit: "MONTH", periodNumberOfUnits: 1, cycles: 1 } }), monthly()), copy);
  const l = paywallLabels(month, "annual", copy);
  assert.equal(l.annualNote, "1 month free");
  assert.equal(l.cta, "Start 1-month free trial");
  const day = resolvePaywallPlans(offer(annual({ introOffer: { price: 0, periodUnit: "DAY", periodNumberOfUnits: 1, cycles: 1 } }), monthly()), copy);
  assert.equal(paywallLabels(day, "annual", copy).annualNote, "1 day free");
});

test("discount: missing numbers, annual not cheaper, floor never over-claims", () => {
  assert.equal(annualDiscountPct(undefined, 12.99), null);
  assert.equal(annualDiscountPct(200, 12.99), null);
  assert.equal(annualDiscountPct(79.99, 15.99), 58);
  const noNumbers = resolvePaywallPlans(offer(annual({ price: undefined }), monthly()), copy);
  assert.equal(paywallLabels(noNumbers, "annual", copy).badge, null);
});

test("a '$' price is inserted literally (no replacement-pattern bugs)", () => {
  const l = paywallLabels(resolvePaywallPlans(offer(annual({ pricePerMonthString: "$&1" }), monthly()), copy), "annual", copy);
  assert.equal(l.annualPerMonth, "$&1/mo");
});

test("custom identifiers match by name when packageType is CUSTOM", () => {
  const p = resolvePaywallPlans(offer({ identifier: "pro_yearly", productIdentifier: "y", packageType: "CUSTOM", priceString: "$59.99" }), copy);
  assert.equal(p.annual.packageId, "pro_yearly");
  assert.equal(p.annual.trial, null);
});
