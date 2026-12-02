/**
 * AMI-216: admin credit adjustments. One D1 batch (atomic):
 *   ledger row (kind `admin`, guarded by the bounds) -> `admin_bonus` update -> audit_log row,
 * each later statement only applies when the ledger row was written. Bounds: policy.ts.
 */
import { z } from "zod";

import { ADMIN_CREDITS_MAX_PER_PERIOD, checkCreditsDelta } from "../../lib/admin-ops/policy";
import { periodOf } from "../../lib/ai-credits";
import { newId } from "../../lib/id";
import type { MirraEnv } from "../../env";
import { getEntitlementTier } from "../ai-budget";
import { ensurePeriod, raw, readPeriod, remainingOf } from "../credits-ledger";
import { auditStatement, authorizeFor, invalid, opsError, reasonSchema, userIdSchema, type AdminOpsDeps, type OpsResult } from "./common";

export const AdjustCreditsSchema = z.object({
  userId: userIdSchema,
  delta: z.number().int(),
  reason: reasonSchema,
  actor: z.string(),
});

export type AdjustCreditsResult = OpsResult<{ period: string; adminBonus: number; remaining: number }>;

export const adjustCredits = async (deps: AdminOpsDeps, input: unknown): Promise<AdjustCreditsResult> => {
  const parsed = AdjustCreditsSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { userId, delta, reason, actor } = parsed.data;
  const auth = await authorizeFor(deps, { act: "adjustCredits", userId, actor });
  if (!auth.ok) return auth;

  const now = deps.now();
  const period = periodOf(new Date(now));
  const tier = await getEntitlementTier(deps.db, userId);
  // Lazy monthly grant first, so the period row exists and the user's grant is never skipped.
  const before = await ensurePeriod(deps.db, deps.env as MirraEnv, userId, tier, period);
  const check = checkCreditsDelta(auth.actor.role, delta, before.adminBonus ?? 0);
  if (!check.ok) return opsError(check.code, check.message);

  const d1 = raw(deps.db);
  const ledgerId = newId();
  const [ins] = await d1.batch([
    d1
      .prepare(
        `INSERT INTO ai_credit_ledger (id, user_id, period, delta, kind, ref_id, idempotency_key, created_at)
         SELECT ?1, ?2, ?3, ?4, 'admin', ?5, ?6, ?7
         WHERE EXISTS (SELECT 1 FROM ai_credit_periods
                       WHERE user_id = ?2 AND period = ?3 AND admin_bonus + ?4 >= 0 AND admin_bonus + ?4 <= ?8)
         ON CONFLICT DO NOTHING
         RETURNING id`,
      )
      .bind(ledgerId, userId, period, delta, auth.actor.adminId, `admin:${ledgerId}`, now, ADMIN_CREDITS_MAX_PER_PERIOD),
    d1
      .prepare(
        `UPDATE ai_credit_periods SET admin_bonus = admin_bonus + ?1, updated_at = ?2
         WHERE user_id = ?3 AND period = ?4 AND EXISTS (SELECT 1 FROM ai_credit_ledger WHERE id = ?5)`,
      )
      .bind(delta, now, userId, period, ledgerId),
    auditStatement(deps.db, {
      userId,
      action: "admin.credits_adjust",
      actor: auth.actor,
      meta: { delta, period, reason },
      now,
      onlyIfLedgerId: ledgerId,
    }),
  ]);
  // A concurrent adjustment moved the balance past a bound between the read and the batch.
  if ((ins?.results?.length ?? 0) === 0) return opsError("conflict", "The balance changed while saving. Nothing was applied; try again.");

  const after = await readPeriod(deps.db, userId, period);
  return { ok: true, period, adminBonus: after?.adminBonus ?? 0, remaining: after ? remainingOf(after, tier) : 0 };
};
