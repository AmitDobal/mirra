/**
 * Pure RevenueCat SDK → port mappers (AMI-218). No RN imports, so they test in Node.
 * Shapes are the subset of `react-native-purchases` v12 the adapter reads.
 */
import type {
  CustomerInfo,
  IntroOffer,
  Offering,
  PurchasesError,
  PurchasesErrorCode,
  TrialEligibility,
  TrialEligibilityMap,
} from "./types";

export type RcCustomerInfo = {
  readonly entitlements: { readonly active: Record<string, unknown> };
  readonly originalAppUserId?: string;
};

export type RcPackage = {
  readonly identifier: string;
  readonly packageType?: string;
  readonly product: {
    readonly identifier: string;
    readonly title?: string;
    readonly priceString?: string;
    readonly pricePerMonthString?: string | null;
    readonly price?: number;
    readonly introPrice?: IntroOffer | null;
  };
};

export type RcOffering = { readonly identifier: string; readonly availablePackages: readonly RcPackage[] };

export type RcOfferings = {
  readonly current: RcOffering | null;
  readonly all: Record<string, RcOffering>;
};

export const mapCustomer = (info: RcCustomerInfo): CustomerInfo => ({
  activeEntitlements: Object.keys(info.entitlements.active),
  originalAppUserId: info.originalAppUserId,
});

/** Keep only the fields the paywall reads; a malformed intro is dropped, never guessed. */
const mapIntro = (intro: IntroOffer | null | undefined): IntroOffer | undefined =>
  intro && Number.isFinite(intro.price) && intro.periodNumberOfUnits > 0
    ? {
        price: intro.price,
        periodUnit: intro.periodUnit,
        periodNumberOfUnits: intro.periodNumberOfUnits,
        cycles: intro.cycles,
      }
    : undefined;

const mapOffering = (offering: RcOffering): Offering => ({
  identifier: offering.identifier,
  packages: offering.availablePackages.map((pkg) => ({
    identifier: pkg.identifier,
    productIdentifier: pkg.product.identifier,
    offeringIdentifier: offering.identifier,
    title: pkg.product.title,
    priceString: pkg.product.priceString,
    packageType: pkg.packageType,
    pricePerMonthString: pkg.product.pricePerMonthString ?? undefined,
    price: pkg.product.price,
    introOffer: mapIntro(pkg.product.introPrice),
  })),
});

/** `current` (the dashboard's chosen offering) first, then the rest — the paywall reads index 0. */
export const mapOfferings = (offerings: RcOfferings): Offering[] => {
  const current = offerings.current;
  const rest = Object.values(offerings.all).filter((o) => o.identifier !== current?.identifier);
  return (current ? [current, ...rest] : rest).map(mapOffering);
};

/** Every package across offerings, current offering first (purchase lookup). */
export const findPackage = (offerings: RcOfferings, packageIdentifier: string): RcPackage | null => {
  const ordered = [offerings.current, ...Object.values(offerings.all)].filter((o): o is RcOffering => !!o);
  for (const o of ordered) {
    const hit = o.availablePackages.find((p) => p.identifier === packageIdentifier);
    if (hit) return hit;
  }
  return null;
};

/** `checkTrialOrIntroductoryPriceEligibility` result: `{ [productId]: { status, description } }`. */
export type RcIntroEligibility = Readonly<Record<string, { readonly status?: unknown } | undefined>>;

/** RevenueCat `INTRO_ELIGIBILITY_STATUS` (numeric enum in v12; names accepted defensively). */
const RC_ELIGIBILITY: Record<string, TrialEligibility> = {
  "0": "unknown",
  "1": "ineligible",
  "2": "eligible",
  "3": "no_intro_offer",
  INTRO_ELIGIBILITY_STATUS_UNKNOWN: "unknown",
  INTRO_ELIGIBILITY_STATUS_INELIGIBLE: "ineligible",
  INTRO_ELIGIBILITY_STATUS_ELIGIBLE: "eligible",
  INTRO_ELIGIBILITY_STATUS_NO_INTRO_OFFER_EXISTS: "no_intro_offer",
};

/** One entry per asked product id; anything missing or unrecognised is `unknown`, never eligible. */
export const mapEligibility = (raw: RcIntroEligibility | null | undefined, productIds: readonly string[]): TrialEligibilityMap => {
  const out: Record<string, TrialEligibility> = {};
  for (const id of productIds) {
    const status = raw?.[id]?.status;
    out[id] = (status != null && RC_ELIGIBILITY[String(status)]) || "unknown";
  }
  return out;
};

/** RevenueCat `PURCHASES_ERROR_CODE` values (strings in v12). */
const RC_CODE: Record<string, PurchasesErrorCode> = {
  "1": "cancelled",
  "3": "purchase_not_allowed",
  "5": "product_unavailable",
  "10": "network",
  "35": "network",
  "23": "not_configured",
};

export const mapRcError = (cause: unknown, fallback: PurchasesErrorCode): PurchasesError => {
  const e = (cause ?? {}) as { code?: unknown; userCancelled?: unknown; message?: unknown };
  const message = typeof e.message === "string" ? e.message : String(cause);
  if (e.userCancelled === true) return { code: "cancelled", message };
  const mapped = e.code != null ? RC_CODE[String(e.code)] : undefined;
  return { code: mapped ?? fallback, message };
};
