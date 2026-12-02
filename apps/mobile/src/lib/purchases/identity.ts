import type { PurchasesPort } from "./types";

/**
 * Keeps the RevenueCat app user id equal to the Mirra user id (AMI-218), so webhook
 * `app_user_id` = `users.id`. logIn after auth, logOut on sign-out; repeats are no-ops and a
 * failed call (offline, not configured) is retried on the next sync. Pure: no RN imports.
 */
export type IdentitySync = {
  /** Mirra id RevenueCat is logged in as (null = anonymous / unknown). */
  readonly current: () => string | null;
  readonly markConfigured: (userId: string | null) => void;
  readonly sync: (userId: string | null) => Promise<boolean>;
};

export const createIdentitySync = (port: () => PurchasesPort): IdentitySync => {
  let rcUser: string | null = null;
  let inflight: Promise<boolean> | null = null;

  const run = async (userId: string | null): Promise<boolean> => {
    if (userId === rcUser) return true;
    const result = userId ? await port().logIn(userId) : await port().logOut();
    if (result.ok) rcUser = userId;
    return result.ok;
  };

  return {
    current: () => rcUser,
    markConfigured: (userId) => {
      rcUser = userId;
    },
    sync: async (userId) => {
      // Serialize so sign-in → sign-out races finish in call order.
      const prev = inflight ?? Promise.resolve(true);
      const next = prev.catch(() => false).then(() => run(userId));
      inflight = next;
      try {
        return await next;
      } catch {
        return false;
      } finally {
        if (inflight === next) inflight = null;
      }
    },
  };
};
