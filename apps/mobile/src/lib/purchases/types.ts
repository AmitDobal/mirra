export type PurchasesErrorCode =
  | "cancelled"
  | "network"
  | "product_unavailable"
  | "purchase_not_allowed"
  | "restore_failed"
  | "not_configured"
  | "unknown";

export type PurchasesError = {
  readonly code: PurchasesErrorCode;
  readonly message: string;
};

export type PackageIdentifier = string;

export type PurchasablePackage = {
  readonly identifier: PackageIdentifier;
  readonly productIdentifier: string;
  readonly offeringIdentifier?: string;
  readonly title?: string;
  readonly priceString?: string;
  /** RevenueCat package type: ANNUAL | MONTHLY | WEEKLY | CUSTOM … (AMI-218). */
  readonly packageType?: string;
  /** Store-localized per-month price (annual plans), e.g. "$6.67". */
  readonly pricePerMonthString?: string;
  /** Store price as a number in the local currency (AMI-214 discount math). */
  readonly price?: number;
  /** Store introductory offer; price 0 = free trial (AMI-214 trial copy). */
  readonly introOffer?: IntroOffer;
};

/** RevenueCat `introPrice` subset. periodUnit: DAY | WEEK | MONTH | YEAR. */
export type IntroOffer = {
  readonly price: number;
  readonly periodUnit: string;
  readonly periodNumberOfUnits: number;
  readonly cycles: number;
};

/**
 * Free-trial / intro-offer eligibility of one product for the current store account (AMI-220).
 * Only `eligible` may show trial copy; `unknown` never does (RevenueCat guidance).
 */
export type TrialEligibility = "eligible" | "ineligible" | "unknown" | "no_intro_offer";

/** Keyed by store product id (`PurchasablePackage.productIdentifier`). Missing id = unknown. */
export type TrialEligibilityMap = Readonly<Record<string, TrialEligibility>>;

export type Offering = {
  readonly identifier: string;
  readonly packages: readonly PurchasablePackage[];
};

export type CustomerInfo = {
  readonly activeEntitlements: readonly string[];
  readonly originalAppUserId?: string;
  /** Stub / trial mirror — never grant Pro via stub alone. */
  readonly isTrialing?: boolean;
};

export type PurchaseResult = {
  readonly customerInfo: CustomerInfo;
};

export type PurchasesConfigureOptions = {
  readonly apiKey: string;
  readonly appUserId?: string | null;
  readonly entitlementId?: string;
};

export type PurchasesResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: PurchasesError };

/** Port for paywall / restore — RevenueCat or stub. */
export interface PurchasesPort {
  configure(
    options: PurchasesConfigureOptions,
  ): Promise<PurchasesResult<void>>;
  logIn(appUserId: string): Promise<PurchasesResult<CustomerInfo>>;
  logOut(): Promise<PurchasesResult<CustomerInfo>>;
  getOfferings(): Promise<PurchasesResult<readonly Offering[]>>;
  purchasePackage(
    packageIdentifier: PackageIdentifier,
  ): Promise<PurchasesResult<PurchaseResult>>;
  restore(): Promise<PurchasesResult<CustomerInfo>>;
  /** Pro gate — stub always false. */
  hasEntitlement(entitlementId: string): Promise<boolean>;
  getCustomerInfo(): Promise<PurchasesResult<CustomerInfo>>;
  /**
   * AMI-220: can this Apple ID still get each product's free trial / intro price? Optional so
   * older adapters and test fakes stay valid; callers treat a missing method as all-unknown.
   */
  checkTrialEligibility?(productIds: readonly string[]): Promise<PurchasesResult<TrialEligibilityMap>>;
}

export const MIRRA_PRO_ENTITLEMENT = "pro" as const;
