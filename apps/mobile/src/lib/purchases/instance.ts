import { env } from "@/lib/config/env";

import { createIdentitySync } from "./identity";
import { createRevenueCatPurchases } from "./revenuecat";
import { createStubPurchases } from "./stub";
import type { PurchasesPort } from "./types";
import { MIRRA_PRO_ENTITLEMENT } from "./types";

let singleton: PurchasesPort | null = null;

/**
 * RevenueCat when `env.revenueCatEnabled` (flag + non-empty key) and not Expo Go
 * (no native module there); otherwise the stub, which never grants Pro.
 */
export const createPurchases = (): PurchasesPort => {
  if (env.revenueCatEnabled && !env.isExpoGo) {
    return createRevenueCatPurchases();
  }
  return createStubPurchases();
};

export const getPurchases = (): PurchasesPort => {
  if (!singleton) {
    singleton = createPurchases();
  }
  return singleton;
};

const identity = createIdentitySync(getPurchases);

/**
 * Call once at app boot (RootLayout). Safe no-op without keys. `appUserId` = signed-in Mirra
 * user id, or null → RevenueCat anonymous id (never a shared env/dev id: purchases would pool).
 */
export const configurePurchases = async (appUserId?: string | null): Promise<void> => {
  const port = getPurchases();
  const result = await port.configure({
    apiKey: env.revenueCatApiKey,
    appUserId: appUserId ?? null,
    entitlementId: MIRRA_PRO_ENTITLEMENT,
  });
  if (result.ok) identity.markConfigured(appUserId ?? null);
};

/** logIn(userId) after auth, logOut on sign-out (null). Never throws. */
export const syncPurchasesUser = (userId: string | null): Promise<boolean> => identity.sync(userId);
