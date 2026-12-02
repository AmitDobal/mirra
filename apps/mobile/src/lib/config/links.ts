/**
 * Public web links (privacy, terms, support) in one place (AMI-221).
 *
 * Switching to the marketing-site domain is one env change: set `EXPO_PUBLIC_SITE_URL`
 * (e.g. in the EAS `production` environment). Unset → the current operator URLs below,
 * so builds without the env behave exactly as before.
 *
 * No React Native imports: `node --test` loads this file directly.
 */

/** Current live legal pages (operator site). Used when `EXPO_PUBLIC_SITE_URL` is unset. */
export const FALLBACK_SITE_URL = "https://adtechservices.in";

export type AppLinks = {
  readonly siteUrl: string;
  readonly privacyUrl: string;
  readonly termsUrl: string;
  /** Marketing site only: the operator fallback has no support page, so this is null there. */
  readonly supportUrl: string | null;
};

const trimSlash = (url: string): string => url.replace(/\/+$/, "");

/** Builds the link set from a site base URL. Blank or non-https input falls back to the operator site. */
export const buildLinks = (siteUrl: string | undefined | null): AppLinks => {
  const raw = trimSlash((siteUrl ?? "").trim());
  const custom = /^https:\/\/[^/\s]+/.test(raw) ? raw : null;
  const base = custom ?? FALLBACK_SITE_URL;
  return {
    siteUrl: base,
    privacyUrl: `${base}/privacy`,
    termsUrl: `${base}/terms`,
    supportUrl: custom ? `${custom}/support` : null,
  };
};

/** Static `process.env.EXPO_PUBLIC_*` access so Metro inlines it at bundle time (see `env.ts`). */
export const links: AppLinks = buildLinks(process.env.EXPO_PUBLIC_SITE_URL);
