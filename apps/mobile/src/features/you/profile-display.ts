import type { MeAccount, MeEntitlement, MeUser } from "@/lib/api/me";

const PROVIDER_LABELS: Record<string, string> = {
  google: "Google",
  apple: "Apple",
  credential: "Email",
  email: "Email",
};

/** Human label for Better Auth `providerId`; unknown ids title-cased. */
export const providerLabel = (providerId: string): string => {
  const known = PROVIDER_LABELS[providerId.toLowerCase()];
  if (known) return known;
  return providerId.replace(/[_-]+/g, " ").replace(/^\w/, (c) => c.toUpperCase());
};

/** Deduped connected-account labels for settings rows. */
export const connectedAccountLabels = (accounts: readonly MeAccount[]): string[] => {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const a of accounts) {
    const label = providerLabel(a.providerId);
    if (seen.has(label)) continue;
    seen.add(label);
    out.push(label);
  }
  return out;
};

/**
 * Sign in with Apple "Hide my email" (AMI-217): `x7k2…@privaterelay.appleid.com`. The local part is
 * random, so it never becomes a name or initials; the address itself is still shown where emails are.
 */
export const isAppleRelayEmail = (email: string | null | undefined): boolean =>
  /@privaterelay\.appleid\.com$/i.test(email?.trim() ?? "");

/** Email local part usable as a name, or null (relay / empty). */
const emailName = (user: MeUser | null): string | null => {
  const e = user?.email?.trim();
  if (!e || isAppleRelayEmail(e)) return null;
  return e.split("@")[0] || null;
};

export const displayName = (user: MeUser | null, fallback: string): string =>
  user?.name?.trim() || emailName(user) || fallback;

export const displaySubtitle = (user: MeUser | null, fallback: string): string => {
  const e = user?.email?.trim();
  if (e) return e;
  return fallback;
};

/** Up to 2 initials from name/email; empty when nothing useful (no name + relay email). */
export const initialsFrom = (user: MeUser | null): string => {
  const name = user?.name?.trim();
  const raw = name || emailName(user) || "";
  if (!raw) return "";
  const parts = name ? raw.split(/\s+/).filter(Boolean) : [raw];
  const letters = parts.map((p) => p[0]?.toUpperCase() ?? "").filter(Boolean);
  return letters.slice(0, 2).join("");
};

const SUB_LABELS: Record<MeEntitlement["status"], string> = {
  trial: "Pro · Trial",
  active: "Pro · Active",
  grace: "Pro · Grace period",
  expired: "Pro · Expired",
  none: "Free",
};

/** S41 Account → Subscription second line, from `me.entitlement.status`. */
export const subscriptionLabel = (ent: MeEntitlement | null | undefined): string =>
  ent ? SUB_LABELS[ent.status] : "Checking…";

/** PRO badge when entitlement is trial/active/grace. */
export const showProBadge = (ent: MeEntitlement | null | undefined): boolean => {
  if (!ent) return false;
  return ent.status === "trial" || ent.status === "active" || ent.status === "grace";
};
