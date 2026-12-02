import assert from "node:assert/strict";
import { test } from "node:test";

import { resolvePaywallPlans } from "./paywall-prices.ts";

const copy = {
  annualPrice: "$79.99",
  annualPerMo: "7 days free, then $79.99/yr. · $6.67 / mo",
  annualNoteStore: "7 days free, then {price}/yr.",
  perMonthSuffix: " · {perMonth} / mo",
  monthlyPrice: "$12.99",
  monthlyNote: "Flexible monthly billing",
};

test("store prices win when offerings load", () => {
  const p = resolvePaywallPlans(
    [{ identifier: "main", packages: [
      { identifier: "$rc_annual", productIdentifier: "a", packageType: "ANNUAL", priceString: "€89,99", pricePerMonthString: "€7,50" },
      { identifier: "$rc_monthly", productIdentifier: "m", packageType: "MONTHLY", priceString: "€13,99" },
    ] }],
    copy,
  );
  assert.equal(p.annual.price, "€89,99");
  assert.equal(p.annual.note, "7 days free, then €89,99/yr. · €7,50 / mo");
  assert.equal(p.monthly.price, "€13,99");
  assert.equal(p.annual.packageId, "$rc_annual");
  assert.ok(p.annual.fromStore && p.monthly.fromStore);
});

test("offerings failed → copy fallback + default package ids", () => {
  const p = resolvePaywallPlans([], copy);
  assert.equal(p.annual.price, "$79.99");
  assert.equal(p.annual.note, copy.annualPerMo);
  assert.equal(p.monthly.packageId, "$rc_monthly");
  assert.ok(!p.annual.fromStore);
});

test("stub placeholder price ('—') is not shown", () => {
  const p = resolvePaywallPlans([{ identifier: "default", packages: [{ identifier: "$rc_annual", productIdentifier: "a", priceString: "—" }] }], copy);
  assert.equal(p.annual.price, "$79.99");
});

test("custom identifiers match by name when packageType is CUSTOM", () => {
  const p = resolvePaywallPlans([{ identifier: "o", packages: [{ identifier: "pro_yearly", productIdentifier: "y", packageType: "CUSTOM", priceString: "$59.99" }] }], copy);
  assert.equal(p.annual.packageId, "pro_yearly");
  assert.equal(p.annual.note, "7 days free, then $59.99/yr.");
});
