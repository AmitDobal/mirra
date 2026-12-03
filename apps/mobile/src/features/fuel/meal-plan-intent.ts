/**
 * One-shot "build my meal plan with Volt" request (spec r6-discoverability §7, chat chip
 * `Make a meal plan`). The chip tap sets it and opens Fuel; the plan section takes it once.
 *
 * In memory on purpose, not a route param: a deep link or a restored navigation state can
 * never carry it, so an AI call can only come from a tap in this app run (ai-paywall rule 4).
 * It also expires, so a tap that never reached Fuel cannot fire minutes later.
 * Pure: no RN imports, runs under `tsx --test`.
 */
export const BUILD_INTENT_TTL_MS = 10_000;

export const createBuildIntent = (now: () => number = Date.now) => {
  let requestedAt: number | null = null;
  return {
    request: (): void => {
      requestedAt = now();
    },
    /** True once per request, and only while it is fresh. */
    take: (): boolean => {
      const at = requestedAt;
      requestedAt = null;
      return at !== null && now() - at <= BUILD_INTENT_TTL_MS;
    },
  };
};

export const mealPlanBuildIntent = createBuildIntent();
