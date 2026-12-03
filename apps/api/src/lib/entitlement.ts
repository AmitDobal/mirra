import type { AppDB } from "../db";
import { proRequired } from "./errors";
import { getEntitlementTier } from "../services/ai-budget";

/**
 * RBAC-lite: free vs pro (RevenueCat-synced entitlements). No admin roles.
 * AMI-224: every AI endpoint calls this (via `requireAiAccess`); a free / expired user gets
 * 403 `pro_required` with `paywall: true`.
 */
export const requirePro = async (db: AppDB, userId: string, feature?: string): Promise<void> => {
  const tier = await getEntitlementTier(db, userId);
  if (tier !== "pro") {
    throw proRequired(feature);
  }
};

/** AMI-224 alias used by AI routes: same check, names the feature in the error. */
export const requireAiAccess = (db: AppDB, userId: string, feature: string): Promise<void> =>
  requirePro(db, userId, feature);
