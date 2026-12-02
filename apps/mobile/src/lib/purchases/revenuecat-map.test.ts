import assert from "node:assert/strict";
import { test } from "node:test";

import { findPackage, mapCustomer, mapOfferings, mapRcError } from "./revenuecat-map.ts";

const pkg = (identifier: string, packageType: string, priceString: string) => ({
  identifier,
  packageType,
  product: { identifier: `mirra_${identifier}`, priceString, pricePerMonthString: "$6.67" },
});
const offerings = {
  current: { identifier: "main", availablePackages: [pkg("$rc_annual", "ANNUAL", "$79.99")] },
  all: {
    legacy: { identifier: "legacy", availablePackages: [pkg("$rc_monthly", "MONTHLY", "$9.99")] },
    main: { identifier: "main", availablePackages: [pkg("$rc_annual", "ANNUAL", "$79.99")] },
  },
};

test("current offering comes first, no duplicate", () => {
  const out = mapOfferings(offerings);
  assert.deepEqual(out.map((o) => o.identifier), ["main", "legacy"]);
  assert.equal(out[0]?.packages[0]?.packageType, "ANNUAL");
  assert.equal(out[0]?.packages[0]?.pricePerMonthString, "$6.67");
});

test("no current offering keeps all", () => {
  assert.equal(mapOfferings({ ...offerings, current: null }).length, 2);
});

test("findPackage searches every offering", () => {
  assert.equal(findPackage(offerings, "$rc_monthly")?.product.identifier, "mirra_$rc_monthly");
  assert.equal(findPackage(offerings, "nope"), null);
});

test("customer info maps active entitlement keys", () => {
  assert.deepEqual(mapCustomer({ entitlements: { active: { pro: {} } } }).activeEntitlements, ["pro"]);
});

test("RevenueCat errors map to port codes", () => {
  assert.equal(mapRcError({ userCancelled: true, message: "x" }, "unknown").code, "cancelled");
  assert.equal(mapRcError({ code: "1", message: "x" }, "unknown").code, "cancelled");
  assert.equal(mapRcError({ code: "10", message: "x" }, "unknown").code, "network");
  assert.equal(mapRcError({ code: "5", message: "x" }, "unknown").code, "product_unavailable");
  assert.equal(mapRcError(new Error("boom"), "restore_failed").code, "restore_failed");
});

test("AMI-214: numeric price + free intro offer map through; malformed intro is dropped", () => {
  const intro = { price: 0, priceString: "$0.00", period: "P1W", periodUnit: "WEEK", periodNumberOfUnits: 1, cycles: 1 };
  const out = mapOfferings({
    current: {
      identifier: "main",
      availablePackages: [
        { identifier: "$rc_annual", packageType: "ANNUAL", product: { identifier: "a", priceString: "$79.99", price: 79.99, introPrice: intro } },
        { identifier: "$rc_monthly", packageType: "MONTHLY", product: { identifier: "m", priceString: "$12.99", price: 12.99, introPrice: null } },
        { identifier: "bad", packageType: "CUSTOM", product: { identifier: "b", introPrice: { ...intro, periodNumberOfUnits: 0 } } },
      ],
    },
    all: {},
  });
  const [annual, monthly, bad] = out[0]?.packages ?? [];
  assert.equal(annual?.price, 79.99);
  assert.deepEqual(annual?.introOffer, { price: 0, periodUnit: "WEEK", periodNumberOfUnits: 1, cycles: 1 });
  assert.equal(monthly?.introOffer, undefined);
  assert.equal(bad?.introOffer, undefined);
});
