# AMI-220 — Paywall trial eligibility + accurate legal line (App Store 3.1.2)

**Go-live P1** · **Depends:** AMI-214 (Paywall v3, on `integrate/round4`), AMI-218 (RevenueCat live) · Guideline 3.1.2: misleading trial or billing text gets the app rejected.

## Gap today
1. The app never asks whether this Apple ID can still get the annual plan's free trial. A returning or lapsed subscriber sees "7 days free" and is charged at once.
2. The legal line (`storeCopy.legal`) always says "after 7-day trial", also when the monthly plan (no trial) is selected. AMI-214 kept it verbatim; that rule is lifted here.

## Scope
1. Purchases port: optional `checkTrialEligibility(productIds)` (backward compatible, factory unchanged). RevenueCat adapter → `Purchases.checkTrialOrIntroductoryPriceEligibility` (react-native-purchases 12.x). Stub → `unknown` for every id.
2. Paywall: trial copy (CTA, plan-card trial note) only when the selected package has a free intro offer **and** eligibility is `eligible`. Otherwise CTA "Subscribe" and no trial claim anywhere.
3. Legal line per state, prices and periods from the offering (copy prices only when offerings fail):
   - trial: "Free for N days, then $X per year. Auto-renews until cancelled. Cancel in Apple ID settings at least 24 hours before the trial ends. See Terms and Privacy."
   - no trial: "$X per month|year. Auto-renews until cancelled. Cancel in Apple ID settings at least 24 hours before renewal. See Terms and Privacy."
4. The paywall never waits on the eligibility call: bounded timeout, throws and slow calls fall back to "no trial claim".
5. Alerts that said "Start the free trial" (blocked close, restore found nothing) become neutral ("choose a plan").
6. Marketing site (`mirra-web/apps/site/src/lib/site.ts`, "7 days free" on annual): change only if it becomes inaccurate. New subscribers still get the trial, so no change.

## Unknown-eligibility policy (decision)
RevenueCat's SDK docs for `checkTrialOrIntroductoryPriceEligibility`: "The best course of action on unknown status is to display the non-intro pricing, to not create a misleading situation." We follow that: `unknown` (returned by RevenueCat, the stub, a timeout, a thrown call or a missing method) shows no trial claim. On iOS 15+ RevenueCat computes eligibility through StoreKit 2, so `unknown` is rare for real users. An eligible user who taps "Subscribe" still gets the trial on Apple's sheet: under-claiming is safe, over-claiming is a 3.1.2 rejection. The policy is one function (`showsTrial` in `paywall-prices.ts`) if it must change. Android always returns `unknown` (no trial copy there until Play eligibility is wired).

## What can break (each has a test or a reason)
eligible / ineligible / RC unknown / no intro offer · offerings failed (copy fallback, no trial claim) · monthly selected · annual selected · switching plans (labels recompute per render) · Expo Go stub (unknown → no claim) · eligibility call throws / never resolves / returns not-ok / adapter lacks the method · only one plan in the offering · paid intro offer (not a free trial) · legal word budget (legal lines are excluded from `visual-budget.ts`, spec §2).

## Acceptance criteria
- Tests: adapter maps RC status codes (0–3) and failures; eligibility fetch never throws and times out; labels + legal line for every state above.
- No trial wording on screen for an ineligible Apple ID; CTA "Subscribe"; legal line states the price and period of the selected plan.
- `npm run typecheck -w @mirra/mobile` green; files ≤300 lines; theme tokens only; s72 layout unchanged.
