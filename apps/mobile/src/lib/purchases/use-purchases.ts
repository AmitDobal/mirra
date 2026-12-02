import { useCallback, useState } from "react";

import { syncSubscription } from "@/lib/api/subscription";
import { getAuthUserId, hasSession } from "@/lib/auth";
import { useEntitlementStore } from "@/stores/entitlement-store";
import { useMeStore } from "@/stores/me-store";

import { getPurchases, syncPurchasesUser } from "./instance";
import type { Offering, PackageIdentifier, PurchasesError, TrialEligibilityMap } from "./types";
import { fallbackEntitlementStatus } from "./refresh-entitlement-fallback";
import { hasProEntitlement, restoreWithLogin } from "./restore-flow";
import { confirmProWithServer } from "./server-confirm";
import { fetchTrialEligibility } from "./trial-eligibility";
import { MIRRA_PRO_ENTITLEMENT } from "./types";

type PurchaseState = {
  readonly loading: boolean;
  readonly error: PurchasesError | null;
  readonly offerings: readonly Offering[];
  /** AMI-220: per product id; empty = unknown → the paywall makes no trial claim. */
  readonly trialEligibility: TrialEligibilityMap;
};

const initial: PurchaseState = {
  loading: false,
  error: null,
  offerings: [],
  trialEligibility: {},
};

/** AMI-218: Pro is the API's call (webhook / server REST sync). Re-read /v1/me after the store. */
const confirmWithServer = () =>
  confirmProWithServer({
    sync: syncSubscription,
    readStatus: async () =>
      (await useMeStore.getState().ensureMe({ force: true })).entitlement.status,
  });

const IDENTITY_ERROR: PurchasesError = {
  code: "network",
  message: "Couldn't reach the App Store. Check your connection and try again.",
};

/** Hook for paywall screens — syncs entitlement into Zustand after purchase/restore. */
export const usePurchases = () => {
  const [state, setState] = useState<PurchaseState>(initial);
  const setFromCustomer = useEntitlementStore((s) => s.setFromCustomer);
  const setStatus = useEntitlementStore((s) => s.setStatus);
  const isPro = useEntitlementStore((s) => s.isPro);
  const status = useEntitlementStore((s) => s.status);

  const refreshEntitlement = useCallback(async () => {
    const port = getPurchases();
    const entitled = await port.hasEntitlement(MIRRA_PRO_ENTITLEMENT);
    const info = await port.getCustomerInfo();
    if (info.ok) {
      setFromCustomer(info.value, MIRRA_PRO_ENTITLEMENT);
      return;
    }
    setStatus(fallbackEntitlementStatus(entitled));
  }, [setFromCustomer, setStatus]);

  const loadOfferings = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    const port = getPurchases();
    const result = await port.getOfferings();
    if (!result.ok) {
      setState((s) => ({ ...s, loading: false, error: result.error }));
      return;
    }
    // AMI-220: prices and trial eligibility land in one render (no "trial" → "no trial" flip).
    // Bounded by TRIAL_ELIGIBILITY_TIMEOUT_MS; the paywall stays usable on fallback copy meanwhile.
    const productIds = (result.value[0]?.packages ?? []).map((p) => p.productIdentifier);
    const trialEligibility = await fetchTrialEligibility(port, productIds);
    setState((s) => ({
      ...s,
      loading: false,
      offerings: result.value,
      trialEligibility,
    }));
  }, []);

  const purchase = useCallback(
    async (packageIdentifier: PackageIdentifier) => {
      setState((s) => ({ ...s, loading: true, error: null }));
      // The webhook keys on app_user_id: never buy while RevenueCat is on another / anonymous id.
      if (hasSession() && !(await syncPurchasesUser(getAuthUserId()))) {
        setState((s) => ({ ...s, loading: false, error: IDENTITY_ERROR }));
        return { ok: false as const, error: IDENTITY_ERROR };
      }
      const result = await getPurchases().purchasePackage(packageIdentifier);
      if (!result.ok) {
        setState((s) => ({ ...s, loading: false, error: result.error }));
        return result;
      }
      // Store receipt = in-session bridge only; API Pro arrives via webhook / server sync.
      setFromCustomer(result.value.customerInfo, MIRRA_PRO_ENTITLEMENT);
      if (hasProEntitlement(result.value.customerInfo, MIRRA_PRO_ENTITLEMENT)) {
        await confirmWithServer();
      }
      setState((s) => ({ ...s, loading: false }));
      return result;
    },
    [setFromCustomer],
  );

  const restore = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    const result = await restoreWithLogin(
      getPurchases(),
      hasSession() ? getAuthUserId() : null,
    );
    if (!result.ok) {
      setState((s) => ({ ...s, loading: false, error: result.error }));
      return result;
    }
    setFromCustomer(result.value, MIRRA_PRO_ENTITLEMENT);
    if (hasProEntitlement(result.value, MIRRA_PRO_ENTITLEMENT)) {
      await confirmWithServer();
    }
    setState((s) => ({ ...s, loading: false }));
    return result;
  }, [setFromCustomer]);

  return {
    ...state,
    isPro,
    status,
    loadOfferings,
    purchase,
    restore,
    refreshEntitlement,
  };
};
