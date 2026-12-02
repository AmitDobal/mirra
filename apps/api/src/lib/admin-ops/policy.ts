/**
 * AMI-216: hard ceilings for admin console writes. The admin console mirrors these for display only;
 * this Worker is the one that enforces them. Change here first, then the console's copy
 * (mirra-web `apps/admin/src/lib/caps.ts`).
 */
import type { AdminRole } from "./actor-token";

/** Max credits one AdminOps call may add or remove, per role. */
export const ADMIN_CREDITS_PER_OP: Record<AdminRole, number> = { owner: 500, support: 100 };

/**
 * Max admin credits a user can hold in one UTC month (`ai_credit_periods.admin_bonus`).
 * Removals only take back admin-given credits: the balance never goes below 0.
 * Admin credits belong to the current period and lapse at the monthly reset, like the grant.
 */
export const ADMIN_CREDITS_MAX_PER_PERIOD = 1_000;

/** Reasons are stored in the audit log; keep them short and free of personal data. */
export const ADMIN_REASON_MIN = 3;
export const ADMIN_REASON_MAX = 200;

/**
 * Methods a role may call. Account deletion is owner only.
 * `resyncSubscription` (AMI-219) only pulls RevenueCat's truth into D1; it never grants or changes
 * billing, so support may run it and it needs no step-up.
 */
const ROLE_METHODS: Record<AdminRole, ReadonlySet<string>> = {
  owner: new Set(["adjustCredits", "resetOnboarding", "suspendUser", "unsuspendUser", "deleteAccount", "resyncSubscription"]),
  support: new Set(["adjustCredits", "resetOnboarding", "suspendUser", "unsuspendUser", "resyncSubscription"]),
};

export const roleMay = (role: AdminRole, method: string): boolean => ROLE_METHODS[role].has(method);

export type CreditsCheck = { ok: true } | { ok: false; code: "bad_delta" | "over_op_limit" | "over_period_limit" | "below_zero"; message: string };

/** Pure bound check for one credits adjustment (also re-checked inside the SQL guard). */
export const checkCreditsDelta = (role: AdminRole, delta: number, currentAdminBonus: number): CreditsCheck => {
  if (!Number.isSafeInteger(delta) || delta === 0) return { ok: false, code: "bad_delta", message: "Delta must be a whole number, not 0." };
  const perOp = ADMIN_CREDITS_PER_OP[role];
  if (Math.abs(delta) > perOp) return { ok: false, code: "over_op_limit", message: `A ${role} can change at most ${perOp} credits per action.` };
  const next = currentAdminBonus + delta;
  if (next < 0) return { ok: false, code: "below_zero", message: `Only admin-given credits can be removed (${currentAdminBonus} this month).` };
  if (next > ADMIN_CREDITS_MAX_PER_PERIOD) {
    return { ok: false, code: "over_period_limit", message: `Admin credits are capped at ${ADMIN_CREDITS_MAX_PER_PERIOD} per user per month.` };
  }
  return { ok: true };
};
