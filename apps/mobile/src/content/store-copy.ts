import { Platform } from "react-native";

const android = Platform.OS === "android";

/** Store-account wording: Apple ID on iOS, Google Play on Android (AMI-177). */
const account = android ? "Google Play account" : "Apple ID";
const manageIn = android ? "Google Play subscriptions" : "Apple ID settings";

export const storeCopy = {
  /**
   * S72 legal line (AMI-220), filled per selected plan + trial eligibility in `paywall-legal.ts`.
   * `{trial}` `{price}` `{period}` come from the RevenueCat offering (copy prices only as fallback).
   */
  legalTrial: `Free for {trial}, then {price} per {period}. Auto-renews until cancelled. Cancel in ${manageIn} at least 24 hours before the trial ends. See Terms and Privacy.`,
  legalPaid: `{price} per {period}. Auto-renews until cancelled. Cancel in ${manageIn} at least 24 hours before renewal. See Terms and Privacy.`,
  restoreNoneBody: `We couldn't find an active Mirra Pro plan on this ${account}. Choose a plan or try a different account.`,
  /** You > Connected health row (AMI-183): Health Connect on Android. */
  healthRow: android ? "Health Connect" : "Apple Health / Watch",
} as const;
