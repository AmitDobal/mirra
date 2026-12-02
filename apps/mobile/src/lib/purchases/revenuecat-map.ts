/**
 * Pure RevenueCat SDK → port mappers (AMI-218). No RN imports, so they test in Node.
 * Shapes are the subset of `react-native-purchases` v12 the adapter reads.
 */
import type { CustomerInfo, Offering, PurchasesError, PurchasesErrorCode } from "./types";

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
