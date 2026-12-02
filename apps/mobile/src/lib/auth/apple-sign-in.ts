import * as Crypto from "expo-crypto";

import { postAppleToken } from "@/lib/api/auth-providers";
import { authClient } from "@/lib/auth/auth-client";
import { getBearerToken } from "@/lib/auth/session";
import { errorMessage, logger } from "@/lib/logger";

import { appleNameFrom, isAppleCancel } from "./apple-availability";
import { loadAppleAuth } from "./apple-native";

/** What the native sheet hands back (only the fields the API needs). */
export type AppleCredential = {
  readonly identityToken: string;
  readonly authorizationCode: string | null;
  readonly rawNonce: string;
  readonly name?: { firstName?: string; lastName?: string };
  readonly email: string | null;
};

export type AppleStep<T> =
  | { readonly kind: "ok"; readonly value: T }
  | { readonly kind: "cancel" }
  | { readonly kind: "error"; readonly message: string };

const friendly = (raw: string): string =>
  /network|fetch failed|failed to fetch/i.test(raw)
    ? "Network error during Apple sign-in. Check your connection and try again."
    : raw || "Could not sign in with Apple";

/**
 * Step 1 — native Apple sheet. Apple gets SHA-256(rawNonce); the API gets the
 * raw nonce and checks the token's `nonce` claim against its hash (replay guard).
 */
export const requestAppleCredential = async (): Promise<AppleStep<AppleCredential>> => {
  const apple = loadAppleAuth();
  if (!apple) return { kind: "error", message: "Sign in with Apple is not available on this device." };
  const rawNonce = Crypto.randomUUID();
  try {
    const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
    const cred = await apple.signInAsync({
      requestedScopes: [apple.AppleAuthenticationScope.FULL_NAME, apple.AppleAuthenticationScope.EMAIL],
      nonce: hashed,
    });
    if (!cred.identityToken) return { kind: "error", message: "Apple did not return an identity token." };
    return {
      kind: "ok",
      value: {
        identityToken: cred.identityToken,
        authorizationCode: cred.authorizationCode,
        rawNonce,
        name: appleNameFrom(cred.fullName),
        email: cred.email,
      },
    };
  } catch (err) {
    if (isAppleCancel(err)) return { kind: "cancel" };
    const message = errorMessage(err);
    logger.error("auth.apple.sheet_failed", { message });
    return { kind: "error", message: friendly(message) };
  }
};

const userIdFrom = (data: unknown): string | null => {
  const id = (data as { user?: { id?: unknown } } | null)?.user?.id;
  return typeof id === "string" && id.length > 0 ? id : null;
};

/**
 * Step 2 — Better Auth native id-token sign-in (same users/accounts/session as
 * Google). The bearer arrives via `set-auth-token` (auth-client onSuccess).
 * Then hand the one-time code to the API so deletion can revoke (best effort).
 */
export const exchangeAppleCredential = async (
  cred: AppleCredential,
): Promise<AppleStep<{ userId: string; bearer: string | null }>> => {
  try {
    const user = cred.name ? { name: cred.name, ...(cred.email ? { email: cred.email } : {}) } : undefined;
    const result = await authClient.signIn.social({
      provider: "apple",
      idToken: { token: cred.identityToken, nonce: cred.rawNonce, ...(user ? { user } : {}) },
    });
    if (result.error) {
      logger.error("auth.apple.better_auth_failed", { message: result.error.message ?? "" });
      return { kind: "error", message: friendly(result.error.message ?? "") };
    }
    const userId = userIdFrom(result.data) ?? (await authClient.getSession()).data?.user?.id ?? null;
    if (!userId) return { kind: "error", message: "Apple sign-in did not return a session" };
    if (cred.authorizationCode) {
      void postAppleToken(cred.authorizationCode).catch((err: unknown) =>
        logger.warn("auth.apple.code_post_failed", { message: errorMessage(err) }),
      );
    }
    return { kind: "ok", value: { userId, bearer: getBearerToken() } };
  } catch (err) {
    const message = errorMessage(err);
    logger.error("auth.apple.exception", { message });
    return { kind: "error", message: friendly(message) };
  }
};
