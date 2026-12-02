import type { Offering, PurchasablePackage } from "@/lib/purchases/types";

/**
 * AMI-218: paywall plan prices come from RevenueCat offerings (App Store localized). When
 * offerings fail or a package is missing, the Stitch copy prices stay as the fallback.
 * Pure (no RN imports) so it tests in Node.
 */
export type PaywallPlanCopy = {
  readonly annualPrice: string;
  readonly annualPerMo: string;
  readonly annualNoteStore: string;
  readonly perMonthSuffix: string;
  readonly monthlyPrice: string;
  readonly monthlyNote: string;
};

export type PaywallPlanView = {
  readonly packageId: string;
  readonly price: string;
  readonly note: string;
  readonly fromStore: boolean;
};

const isAnnual = (p: PurchasablePackage) => p.packageType === "ANNUAL" || /annual|year/i.test(p.identifier);
const isMonthly = (p: PurchasablePackage) => p.packageType === "MONTHLY" || /month/i.test(p.identifier);

/** A real store price (the stub ships "—"). */
const realPrice = (s: string | undefined): s is string => !!s && /\d/.test(s);

export const resolvePaywallPlans = (
  offerings: readonly Offering[],
  copy: PaywallPlanCopy,
): { readonly annual: PaywallPlanView; readonly monthly: PaywallPlanView } => {
  const packages = offerings[0]?.packages ?? [];
  const annualPkg = packages.find(isAnnual);
  const monthlyPkg = packages.find(isMonthly);

  const annualPrice = annualPkg && realPrice(annualPkg.priceString) ? annualPkg.priceString : null;
  const perMonth = annualPkg?.pricePerMonthString;
  const annualNote = annualPrice
    ? copy.annualNoteStore.replace("{price}", annualPrice) +
      (realPrice(perMonth) ? copy.perMonthSuffix.replace("{perMonth}", perMonth) : "")
    : copy.annualPerMo;
  const monthlyPrice = monthlyPkg && realPrice(monthlyPkg.priceString) ? monthlyPkg.priceString : null;

  return {
    annual: {
      packageId: annualPkg?.identifier ?? "$rc_annual",
      price: annualPrice ?? copy.annualPrice,
      note: annualNote,
      fromStore: annualPrice !== null,
    },
    monthly: {
      packageId: monthlyPkg?.identifier ?? "$rc_monthly",
      price: monthlyPrice ?? copy.monthlyPrice,
      note: copy.monthlyNote,
      fromStore: monthlyPrice !== null,
    },
  };
};
