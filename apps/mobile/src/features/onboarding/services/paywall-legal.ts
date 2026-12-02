/**
 * AMI-220: the s72 legal line, true for the selected plan and this account's trial eligibility
 * (App Store Guideline 3.1.2). Pure (no RN imports) so it tests in Node. Legal lines are not
 * counted in the visual word budget (`visual-budget.ts`, spec §2).
 */
import type { PaywallPlanId, TrialLength } from "./paywall-prices";

export type PaywallLegalCopy = {
  /** `{trial}` `{price}` `{period}`; the store-settings name is already filled in (store-copy). */
  readonly legalTrial: string;
  /** `{price}` `{period}`. */
  readonly legalPaid: string;
  readonly trialForDay: string;
  readonly trialForDays: string;
  readonly trialForMonth: string;
  readonly trialForMonths: string;
  readonly periodYear: string;
  readonly periodMonth: string;
};

/** Every `{key}` from `vars`; function replacer so "$&" in a price is inserted literally. */
export const fillAll = (template: string, vars: Readonly<Record<string, string | number>>): string =>
  template.replace(/\{(\w+)\}/g, (whole, key: string) => (key in vars ? String(vars[key]) : whole));

const trialLength = (t: TrialLength, copy: PaywallLegalCopy): string => {
  if (t.unit === "day") return t.count === 1 ? copy.trialForDay : fillAll(copy.trialForDays, { n: t.count });
  return t.count === 1 ? copy.trialForMonth : fillAll(copy.trialForMonths, { n: t.count });
};

/**
 * `trial` = the trial actually shown for this plan (null when the plan has none, or the account
 * is not confirmed eligible). Price and period always belong to the plan the CTA buys.
 */
export const paywallLegal = (
  plan: PaywallPlanId,
  price: string,
  trial: TrialLength | null,
  copy: PaywallLegalCopy,
): string => {
  const period = plan === "annual" ? copy.periodYear : copy.periodMonth;
  if (trial) return fillAll(copy.legalTrial, { trial: trialLength(trial, copy), price, period });
  return fillAll(copy.legalPaid, { price, period });
};
