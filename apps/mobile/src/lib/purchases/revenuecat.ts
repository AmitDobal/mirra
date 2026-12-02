import {
  findPackage,
  mapCustomer,
  mapEligibility,
  mapOfferings,
  mapRcError,
  type RcCustomerInfo,
  type RcIntroEligibility,
  type RcOfferings,
  type RcPackage,
} from "./revenuecat-map";
import type {
  PackageIdentifier,
  PurchasesConfigureOptions,
  PurchasesError,
  PurchasesPort,
  PurchasesResult,
} from "./types";

const ok = <T>(value: T): PurchasesResult<T> => ({ ok: true, value });

const err = (error: PurchasesError): PurchasesResult<never> => ({
  ok: false,
  error,
});

const notConfigured = (message = "RevenueCat not configured"): PurchasesResult<never> =>
  err({ code: "not_configured", message });

/** Subset of `react-native-purchases` v12 the adapter calls. */
type RcSdk = {
  configure: (opts: { apiKey: string; appUserID?: string }) => void;
  logIn: (id: string) => Promise<{ customerInfo: RcCustomerInfo }>;
  logOut: () => Promise<RcCustomerInfo>;
  isAnonymous: () => Promise<boolean>;
  getOfferings: () => Promise<RcOfferings>;
  purchasePackage: (pkg: RcPackage) => Promise<{ customerInfo: RcCustomerInfo }>;
  restorePurchases: () => Promise<RcCustomerInfo>;
  getCustomerInfo: () => Promise<RcCustomerInfo>;
  /** iOS only in RevenueCat; Android always answers unknown. Optional: older SDK shims lack it. */
  checkTrialOrIntroductoryPriceEligibility?: (productIds: string[]) => Promise<RcIntroEligibility>;
};

const loadRc = (): RcSdk | null => {
  try {
    // Native module: absent in Expo Go / unit tests. `require` (not `import()`) keeps Hermes
    // bytecode export happy; the factory never picks this adapter in Expo Go anyway.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("react-native-purchases") as { default?: RcSdk } & RcSdk;
    return mod.default ?? mod;
  } catch {
    return null;
  }
};

/**
 * RevenueCat adapter (AMI-218). Safe without API keys or the native package: configure returns
 * not_configured and every call fails closed. The client never grants Pro by itself — the API
 * reads Pro from RevenueCat webhooks; the app re-reads `/v1/me` after purchase / restore.
 */
export const createRevenueCatPurchases = (sdk: () => RcSdk | null = loadRc): PurchasesPort => {
  let configured = false;
  let Purchases: RcSdk | null = null;

  const ensure = (): PurchasesResult<RcSdk> => {
    if (!configured || !Purchases) {
      return notConfigured("Call configure with a non-empty RevenueCat API key first.");
    }
    return ok(Purchases);
  };

  return {
    async configure(options: PurchasesConfigureOptions) {
      const key = options.apiKey?.trim();
      if (!key) {
        configured = false;
        Purchases = null;
        return notConfigured("Missing RevenueCat API key");
      }
      if (configured && Purchases) return ok(undefined); // configure once per app launch
      const rc = sdk();
      if (!rc) {
        configured = false;
        return notConfigured("react-native-purchases unavailable (use a dev build + package).");
      }
      try {
        rc.configure({
          apiKey: key,
          ...(options.appUserId ? { appUserID: options.appUserId } : {}),
        });
        Purchases = rc;
        configured = true;
        return ok(undefined);
      } catch (cause) {
        configured = false;
        Purchases = null;
        return err(mapRcError(cause, "unknown"));
      }
    },

    async logIn(appUserId: string) {
      const ready = ensure();
      if (!ready.ok) return ready;
      try {
        const { customerInfo } = await ready.value.logIn(appUserId);
        return ok(mapCustomer(customerInfo));
      } catch (cause) {
        return err(mapRcError(cause, "unknown"));
      }
    },

    async logOut() {
      const ready = ensure();
      if (!ready.ok) return ready;
      try {
        // logOut on an anonymous user throws in RevenueCat; treat it as already logged out.
        if (await ready.value.isAnonymous()) {
          return ok(mapCustomer(await ready.value.getCustomerInfo()));
        }
        return ok(mapCustomer(await ready.value.logOut()));
      } catch (cause) {
        return err(mapRcError(cause, "unknown"));
      }
    },

    async getOfferings() {
      const ready = ensure();
      if (!ready.ok) return ready;
      try {
        return ok(mapOfferings(await ready.value.getOfferings()));
      } catch (cause) {
        return err(mapRcError(cause, "network"));
      }
    },

    async purchasePackage(packageIdentifier: PackageIdentifier) {
      const ready = ensure();
      if (!ready.ok) return ready;
      try {
        const match = findPackage(await ready.value.getOfferings(), packageIdentifier);
        if (!match) {
          return err({ code: "product_unavailable", message: `No package "${packageIdentifier}"` });
        }
        const { customerInfo } = await ready.value.purchasePackage(match);
        return ok({ customerInfo: mapCustomer(customerInfo) });
      } catch (cause) {
        return err(mapRcError(cause, "unknown"));
      }
    },

    async restore() {
      const ready = ensure();
      if (!ready.ok) return ready;
      try {
        return ok(mapCustomer(await ready.value.restorePurchases()));
      } catch (cause) {
        return err(mapRcError(cause, "restore_failed"));
      }
    },

    async hasEntitlement(entitlementId: string) {
      const ready = ensure();
      if (!ready.ok) return false;
      try {
        const info = await ready.value.getCustomerInfo();
        return info.entitlements.active[entitlementId] !== undefined;
      } catch {
        return false;
      }
    },

    async getCustomerInfo() {
      const ready = ensure();
      if (!ready.ok) return ready;
      try {
        return ok(mapCustomer(await ready.value.getCustomerInfo()));
      } catch (cause) {
        return err(mapRcError(cause, "unknown"));
      }
    },

    async checkTrialEligibility(productIds: readonly string[]) {
      const ready = ensure();
      if (!ready.ok) return ready;
      const ids = [...new Set(productIds.filter((id) => id.length > 0))];
      if (ids.length === 0) return ok({});
      const check = ready.value.checkTrialOrIntroductoryPriceEligibility;
      if (typeof check !== "function") return ok(mapEligibility(null, ids));
      try {
        return ok(mapEligibility(await check.call(ready.value, ids), ids));
      } catch (cause) {
        return err(mapRcError(cause, "unknown"));
      }
    },
  };
};
