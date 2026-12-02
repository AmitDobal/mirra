import assert from "node:assert/strict";
import { test } from "node:test";

import { mapEligibility } from "./revenuecat-map.ts";
import { createRevenueCatPurchases } from "./revenuecat.ts";
import { createStubPurchases } from "./stub.ts";
import { fetchTrialEligibility } from "./trial-eligibility.ts";
import type { PurchasesPort } from "./types.ts";

type Port = Pick<PurchasesPort, "checkTrialEligibility">;
const ids = ["mirra_pro_annual", "mirra_pro_monthly"];

test("mapEligibility: RC numeric + named statuses, missing/garbage → unknown", () => {
  const out = mapEligibility(
    { mirra_pro_annual: { status: 2 }, mirra_pro_monthly: { status: 3 }, a: { status: 1 }, b: { status: 0 }, c: { status: "INTRO_ELIGIBILITY_STATUS_INELIGIBLE" }, d: { status: 9 } },
    [...ids, "a", "b", "c", "d", "e"],
  );
  assert.deepEqual(out, {
    mirra_pro_annual: "eligible",
    mirra_pro_monthly: "no_intro_offer",
    a: "ineligible",
    b: "unknown",
    c: "ineligible",
    d: "unknown",
    e: "unknown",
  });
  assert.deepEqual(mapEligibility(null, ["x"]), { x: "unknown" });
});

test("stub (Expo Go) answers unknown for every id", async () => {
  const r = await createStubPurchases().checkTrialEligibility!(ids);
  assert.deepEqual(r, { ok: true, value: { mirra_pro_annual: "unknown", mirra_pro_monthly: "unknown" } });
});

const rcSdk = (check?: (ids: string[]) => Promise<unknown>) => () =>
  ({
    configure: () => undefined,
    ...(check ? { checkTrialOrIntroductoryPriceEligibility: check } : {}),
  }) as never;

test("RC adapter: not configured → not_configured; maps eligible / ineligible", async () => {
  const seen: string[][] = [];
  const port = createRevenueCatPurchases(
    rcSdk(async (asked) => {
      seen.push(asked);
      return { mirra_pro_annual: { status: 1, description: "" }, mirra_pro_monthly: { status: 3, description: "" } };
    }),
  );
  const before = await port.checkTrialEligibility!(ids);
  assert.equal(before.ok, false);
  await port.configure({ apiKey: "appl_test" });
  const r = await port.checkTrialEligibility!([...ids, "mirra_pro_annual", ""]);
  assert.deepEqual(r, { ok: true, value: { mirra_pro_annual: "ineligible", mirra_pro_monthly: "no_intro_offer" } });
  assert.deepEqual(seen, [ids]);
  assert.deepEqual(await port.checkTrialEligibility!([]), { ok: true, value: {} });
});

test("RC adapter: SDK throws → error result; SDK lacks the method → all unknown", async () => {
  const throwing = createRevenueCatPurchases(rcSdk(async () => Promise.reject(new Error("boom"))));
  await throwing.configure({ apiKey: "appl_test" });
  const r = await throwing.checkTrialEligibility!(ids);
  assert.equal(r.ok, false);
  const old = createRevenueCatPurchases(rcSdk());
  await old.configure({ apiKey: "appl_test" });
  assert.deepEqual(await old.checkTrialEligibility!(["x"]), { ok: true, value: { x: "unknown" } });
});

test("fetchTrialEligibility: ok passes through", async () => {
  const port: Port = { checkTrialEligibility: async () => ({ ok: true, value: { mirra_pro_annual: "eligible" } }) };
  assert.deepEqual(await fetchTrialEligibility(port, ids), { mirra_pro_annual: "eligible" });
});

test("fetchTrialEligibility: missing method, no ids, not-ok, async + sync throw → {} (never rejects)", async () => {
  assert.deepEqual(await fetchTrialEligibility({}, ids), {});
  const called: Port = { checkTrialEligibility: async () => assert.fail("must not call with no ids") };
  assert.deepEqual(await fetchTrialEligibility(called, ["", ""]), {});
  const notOk: Port = { checkTrialEligibility: async () => ({ ok: false, error: { code: "network", message: "x" } }) };
  assert.deepEqual(await fetchTrialEligibility(notOk, ids), {});
  const rejects: Port = { checkTrialEligibility: () => Promise.reject(new Error("x")) };
  assert.deepEqual(await fetchTrialEligibility(rejects, ids), {});
  const syncThrow: Port = {
    checkTrialEligibility: () => {
      throw new Error("sync");
    },
  };
  assert.deepEqual(await fetchTrialEligibility(syncThrow, ids), {});
});

test("fetchTrialEligibility: slow call times out to {} and the late answer is dropped", async () => {
  let resolveLate: (v: never) => void = () => undefined;
  const slow: Port = { checkTrialEligibility: () => new Promise((r) => (resolveLate = r as never)) };
  const t0 = Date.now();
  const out = await fetchTrialEligibility(slow, ids, 30);
  assert.deepEqual(out, {});
  assert.ok(Date.now() - t0 < 1000);
  resolveLate({ ok: true, value: { mirra_pro_annual: "eligible" } } as never);
  assert.deepEqual(out, {});
});
