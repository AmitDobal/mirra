/**
 * AMI-216: `AdminOps` RPC entrypoint, re-exported from src/index.ts so Worker `mirra-api` exposes it
 * to the admin console through a service binding:
 *   mirra-admin wrangler.jsonc -> "services": [{ "binding": "MIRRA_API", "service": "mirra-api", "entrypoint": "AdminOps" }]
 * WorkerEntrypoint RPC is not reachable from the public internet. Every write takes `actor`, a token
 * signed by the admin Worker with ADMIN_RPC_SIGNING_SECRET (lib/admin-ops/actor-token.ts).
 * Logic lives in services/admin-ops/* (offline tests: scripts/assert-admin-ops.ts).
 * Contract: docs/03-engineering/admin-ops.md.
 */
import { WorkerEntrypoint } from "cloudflare:workers";

import { createDb } from "../db";
import type { MirraEnv } from "../env";
import { secretUsable } from "../lib/admin-ops/actor-token";
import { monthlyGrantFor, resolveCreditsMode } from "../lib/ai-credits";
import { getObjectStore } from "../lib/object-store";
import { isProductionEnv } from "../lib/runtime-env";
import { getSubscriptionReconciler } from "../lib/subscription-reconciler";
import {
  deleteAccount,
  resetOnboarding,
  setSuspended,
  type DeleteAccountResult,
  type ResetOnboardingResult,
  type SetSuspendedResult,
} from "../services/admin-ops/account";
import type { AdminOpsDeps, OpsError } from "../services/admin-ops/common";
import { adjustCredits, type AdjustCreditsResult } from "../services/admin-ops/credits";
import { resyncSubscriptionOp, type ResyncSubscriptionResult } from "../services/admin-ops/subscription";
import { templatesMaxPerUser } from "../lib/template-limits";

export type AdminOpsHealth = {
  ok: true;
  signing: boolean;
  creditsMode: string;
  production: boolean;
  /** AMI-219: false = REVENUECAT_SECRET_API_KEY unset; `resyncSubscription` refuses with `not_configured`. */
  subscriptionSync: boolean;
  /**
   * AMI-224 hard AI paywall: AI needs a live Pro entitlement (`pro_only`). Grants are the Worker's
   * env config (`AI_CREDITS_FREE_GRANT` default 0, `AI_CREDITS_PRO_GRANT` default 400), read-only here.
   */
  aiGate: { mode: "pro_only"; freeMonthlyGrant: number; proMonthlyGrant: number };
  /** AMI-236: live template cap (`TEMPLATES_MAX_PER_USER`, default 50). */
  templates: { maxPerUser: number };
  methods: string[];
};

const METHODS = ["health", "adjustCredits", "resetOnboarding", "setSuspended", "deleteAccount", "resyncSubscription"];

/** A thrown service never reaches the console raw (SQL / stack text): generic message + log id. */
const neverThrow = async <T extends { ok: boolean }>(method: string, fn: () => Promise<T>): Promise<T | OpsError> => {
  try {
    const r = await fn();
    // Outcome only: never user ids, emails or amounts.
    console.log(JSON.stringify({ msg: "admin_ops.call", method, status: r.ok ? "ok" : ((r as unknown as OpsError).code ?? "error") }));
    return r;
  } catch (err) {
    const logId = crypto.randomUUID().slice(0, 8);
    console.error(JSON.stringify({ msg: "admin_ops.failed", method, logId, error: String(err instanceof Error ? err.message : err).slice(0, 300) }));
    return { ok: false, code: "internal", message: `mirra-api failed (${method}). Nothing was confirmed. Log id ${logId}.` };
  }
};

export class AdminOps extends WorkerEntrypoint<MirraEnv> {
  #deps(): AdminOpsDeps {
    return {
      db: createDb(this.env.DB),
      env: this.env,
      store: getObjectStore(this.env),
      reconciler: getSubscriptionReconciler(this.env),
      now: () => Date.now(),
    };
  }

  /** Read-only, unsigned: lets the console show whether writes can work. */
  async health(): Promise<AdminOpsHealth> {
    return {
      ok: true,
      signing: secretUsable(this.env.ADMIN_RPC_SIGNING_SECRET),
      creditsMode: resolveCreditsMode(this.env),
      production: isProductionEnv(this.env),
      subscriptionSync: getSubscriptionReconciler(this.env).configured,
      aiGate: {
        mode: "pro_only",
        freeMonthlyGrant: monthlyGrantFor(this.env, "free"),
        proMonthlyGrant: monthlyGrantFor(this.env, "pro"),
      },
      templates: { maxPerUser: templatesMaxPerUser(this.env) },
      methods: METHODS,
    };
  }

  /** Add or remove admin credits for the current UTC month. Bounds: lib/admin-ops/policy.ts. */
  async adjustCredits(input: { userId: string; delta: number; reason: string; actor: string }): Promise<AdjustCreditsResult> {
    return neverThrow("adjustCredits", () => adjustCredits(this.#deps(), input));
  }

  async resetOnboarding(input: { userId: string; reason: string; actor: string }): Promise<ResetOnboardingResult> {
    return neverThrow("resetOnboarding", () => resetOnboarding(this.#deps(), input));
  }

  /** Token `act` is `suspendUser` or `unsuspendUser`. */
  async setSuspended(input: { userId: string; suspended: boolean; reason: string; actor: string }): Promise<SetSuspendedResult> {
    return neverThrow("setSuspended", () => setSuspended(this.#deps(), input));
  }

  /** Owner only. Same hard delete as `DELETE /v1/me`. */
  async deleteAccount(input: { userId: string; confirmUserId: string; reason: string; actor: string }): Promise<DeleteAccountResult> {
    return neverThrow("deleteAccount", () => deleteAccount(this.#deps(), input));
  }

  /** AMI-219. Pull RevenueCat's subscriber into `entitlements` (owner + support, no step-up). */
  async resyncSubscription(input: { userId: string; reason: string; actor: string }): Promise<ResyncSubscriptionResult> {
    return neverThrow("resyncSubscription", () => resyncSubscriptionOp(this.#deps(), input));
  }
}
