import Constants, { ExecutionEnvironment } from "expo-constants";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Platform } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { fetchAuthProviders } from "@/lib/api/auth-providers";

import { shouldOfferApple } from "./apple-availability";
import { loadAppleAuth } from "./apple-native";
import { exchangeAppleCredential, requestAppleCredential } from "./apple-sign-in";

type Props = {
  readonly label: string;
  /** True only while the API exchange runs (after the native sheet closes). */
  readonly pending: boolean;
  /** Another provider is mid-flight — block taps. */
  readonly disabled?: boolean;
  readonly onPendingChange: (pending: boolean) => void;
  /** Same contract as Google: awaited so `pending` holds until post-auth routing starts. */
  readonly onSignedIn: (userId: string, bearer?: string | null) => void | Promise<void>;
  readonly onError?: (message: string) => void;
  readonly renderButton: (p: { label: string; disabled: boolean; onPress: () => void }) => ReactNode;
};

/** iOS + real build + native module + API has Apple secrets. Resolves once per mount. */
const useAppleAvailable = (): boolean => {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    let live = true;
    void (async () => {
      const apple = Platform.OS === "ios" ? loadAppleAuth() : null;
      const [nativeAvailable, providers] = await Promise.all([
        apple ? apple.isAvailableAsync().catch(() => false) : Promise.resolve(false),
        apple ? fetchAuthProviders() : Promise.resolve({ google: true, apple: false }),
      ]);
      const ok = shouldOfferApple({
        os: Platform.OS,
        isExpoGo: Constants.executionEnvironment === ExecutionEnvironment.StoreClient,
        nativeAvailable,
        serverEnabled: providers.apple,
      });
      if (live) setAvailable(ok);
    })();
    return () => {
      live = false;
    };
  }, []);
  return available;
};

/**
 * Sign in with Apple (AMI-217). Hidden unless every gate passes, so builds or
 * APIs without Apple keep the Google-only screen. The native sheet runs with no
 * overlay (two stacked modals clash on iOS); the S14b overlay covers the API leg.
 * Cancel is silent per Apple HIG.
 */
export const AppleSignInButton = ({
  label,
  pending,
  disabled = false,
  onPendingChange,
  onSignedIn,
  onError,
  renderButton,
}: Props) => {
  const available = useAppleAvailable();
  const sheetOpen = useRef(false);
  const [busy, setBusy] = useState(false);

  if (!available) return null;

  const handlePress = () => {
    if (pending || busy || disabled || sheetOpen.current) return;
    sheetOpen.current = true;
    setBusy(true);
    void (async () => {
      try {
        const sheet = await requestAppleCredential();
        if (sheet.kind === "cancel") return;
        if (sheet.kind === "error") {
          onError?.(sheet.message);
          return;
        }
        onPendingChange(true);
        try {
          const signed = await exchangeAppleCredential(sheet.value);
          if (signed.kind === "ok") await onSignedIn(signed.value.userId, signed.value.bearer);
          else if (signed.kind === "error") onError?.(signed.message);
        } finally {
          onPendingChange(false);
        }
      } finally {
        sheetOpen.current = false;
        setBusy(false);
      }
    })();
  };

  const shown = pending ? onboardingCopy.auth.appleConnecting : label;
  return <>{renderButton({ label: shown, disabled: pending || busy || disabled, onPress: handlePress })}</>;
};
