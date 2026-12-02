/**
 * Paywall tap handling (AMI-214). Pure (no RN imports) so it tests in Node.
 */
type FailedPurchase = { readonly ok: false; readonly error: { readonly code: string; readonly message: string } };

/**
 * Inline text under the CTA after a failed purchase. A user cancel shows nothing. Anything
 * else (network, not logged in to RevenueCat, Ask to Buy pending, product unavailable) shows
 * the store's message, or the fallback when it is empty.
 */
export const purchaseFailureText = (result: FailedPurchase, fallback: string): string | null => {
  if (result.error.code === "cancelled") return null;
  return result.error.message.trim() || fallback;
};

/**
 * One purchase / restore at a time: a second tap while the store sheet or the server confirm
 * (`/v1/me/subscription/sync` + re-reads) is in flight is dropped, never queued.
 */
export const createSingleFlight = (onBusy: (busy: boolean) => void) => {
  let running = false;
  return async (task: () => Promise<void>): Promise<boolean> => {
    if (running) return false;
    running = true;
    onBusy(true);
    try {
      await task();
    } finally {
      running = false;
      onBusy(false);
    }
    return true;
  };
};
