import { and, eq } from "drizzle-orm";

import type { AppDB } from "../db";
import { accounts } from "../db/schema";
import type { AppleIdentityPort, AppleTokenGrant } from "../ports/apple-identity";

export type AppleAccountTokens = {
  id: string;
  refreshToken: string | null;
  accessToken: string | null;
};

export type AppleRevokeSummary = { revoked: number; skipped: number; failed: number };

/** Apple account rows for a user (usually 0 or 1). */
export const loadAppleAccounts = async (db: AppDB, userId: string): Promise<AppleAccountTokens[]> =>
  db
    .select({ id: accounts.id, refreshToken: accounts.refreshToken, accessToken: accounts.accessToken })
    .from(accounts)
    .where(and(eq(accounts.userId, userId), eq(accounts.providerId, "apple")));

/** Store the exchanged grant on the user's Apple account row. False when the user has no Apple link. */
export const saveAppleGrant = async (db: AppDB, userId: string, grant: AppleTokenGrant): Promise<boolean> => {
  const rows = await loadAppleAccounts(db, userId);
  if (rows.length === 0 || (!grant.refreshToken && !grant.accessToken)) return false;
  await db
    .update(accounts)
    .set({
      ...(grant.refreshToken && { refreshToken: grant.refreshToken }),
      ...(grant.accessToken && { accessToken: grant.accessToken }),
      updatedAt: new Date(),
    })
    .where(and(eq(accounts.userId, userId), eq(accounts.providerId, "apple")));
  return true;
};

/**
 * Revoke every Apple token we hold (refresh preferred, else access). Never throws:
 * account deletion must finish even when Apple is down — failures are counted + logged.
 * `idToken` alone cannot be revoked (Apple only accepts refresh/access tokens).
 */
export const revokeAppleAccounts = async (
  apple: AppleIdentityPort | null,
  rows: AppleAccountTokens[],
  log: (event: string, data: Record<string, unknown>) => void = (event, data) =>
    console.warn(`[apple] ${event}`, JSON.stringify(data)),
): Promise<AppleRevokeSummary> => {
  const summary: AppleRevokeSummary = { revoked: 0, skipped: 0, failed: 0 };
  for (const row of rows) {
    const token = row.refreshToken ?? row.accessToken;
    if (!apple || !token) {
      summary.skipped += 1;
      log("revoke_skipped", { accountId: row.id, reason: apple ? "no_token" : "apple_not_configured" });
      continue;
    }
    try {
      await apple.revokeToken(token, row.refreshToken ? "refresh_token" : "access_token");
      summary.revoked += 1;
    } catch (err) {
      summary.failed += 1;
      log("revoke_failed", { accountId: row.id, message: err instanceof Error ? err.message : String(err) });
    }
  }
  return summary;
};
