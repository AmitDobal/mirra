import { links } from "@/lib/config/links";

import { paywallV3Copy } from "./paywall-copy";
import { storeCopy } from "./store-copy";

/** S72 paywall (AMI-214, v3 strings in `paywall-copy.ts`) + S14 auth copy (split from `onboarding.ts` to keep files ≤300 lines). */
export const checkoutCopy = {
  paywall: {
    ...paywallV3Copy,
    legalTrial: storeCopy.legalTrial,
    legalPaid: storeCopy.legalPaid,
    restoreNoneTitle: "No purchases found",
    restoreNoneBody: storeCopy.restoreNoneBody,
    restoreErrorTitle: "Couldn't restore purchases",
    devTrialFailedTitle: "Dev trial unavailable",
    devTrialFailedBody: "The API dev entitlement route is off (ALLOW_DEV_USER_HEADER). Check the API and try again.",
    restoreErrorFallback: "Something went wrong. Check your connection and try again.",
    purchaseErrorFallback: "That purchase didn't go through. Please try again.",
    // AMI-220: no trial promise here; this Apple ID may not be eligible for one.
    blockedTitle: "Choose a plan to continue",
    blockedBody: "Mirra needs an active plan to open your week. Choose a plan or restore a purchase.",
  },
  auth: {
    wordmark: "Mirra",
    badge: "Plan ready",
    active: "Active",
    planFallbackName: "Your plan",
    perWeek: "/ week",
    kcal: "kcal",
    subtitle: "Create an account to lock in your calibrated workouts and sync across devices.",
    legalLead: "By continuing, you agree to Mirra’s ",
    legalMid: " and ",
    privacyLink: "Privacy Policy",
    termsLink: "Terms of Service",
    privacyUrl: links.privacyUrl,
    termsUrl: links.termsUrl,
    backLabel: "Go back",
    title: "Save your plan",
    apple: "Continue with Apple",
    google: "Continue with Google",
    email: "Continue with Email",
    notNow: "Not now",
    devTester: "Day-test only: Dev Tester (free, no Pro)",
    /** When postAuthIntent is paywall — Dev skips paywall entirely. */
    devTesterPaywall: "Day-test only: Dev Tester → free tabs (skips paywall)",
    comingSoonTitle: "Coming soon",
    comingSoonBody: "This sign-in method is not available yet. Use Google to save your plan.",
    googleMissingTitle: "Google sign-in not configured",
    googleMissingBody:
      "Add EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID (a Google OAuth web client ID) to apps/mobile/.env. On a test device, sign in to a Google account in the browser sheet that opens (Expo Go cannot use the native Google account picker).",
    googlePendingTitle: "Google account verified",
    googlePendingBody:
      "The API cannot accept Google sessions until Better Auth is connected, so you are not signed in yet.",
    googleFailedTitle: "Google sign-in failed",
    googleFailedBody:
      "Could not finish Google sign-in. Check your connection and try again.",
    googleConnecting: "Connecting Google…",
    appleConnecting: "Connecting Apple…",
    appleFailedTitle: "Apple sign-in failed",
    appleFailedBody: "Could not finish Apple sign-in. Check your connection and try again.",
    loadingBodyApple: "Stay here — connecting Apple securely.",
    loadingBadge: "Live AI",
    loadingTitle: "Signing you in…",
    loadingBody: "Stay here — connecting Google securely.",
    authRequiredTitle: "Sign in to continue",
    authRequiredBody: "Choose Google to save your plan.",
    privacy: "Privacy",
    terms: "Terms",
  },
} as const;
