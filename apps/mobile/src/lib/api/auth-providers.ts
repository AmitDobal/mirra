import { apiFetch } from "./client";

/** Mirrors contracts `AuthProvidersResponse`. */
export type AuthProviders = { readonly google: boolean; readonly apple: boolean };

/** GET /api/auth/providers — which sign-in buttons to show. Fails closed (Apple hidden). */
export const fetchAuthProviders = async (): Promise<AuthProviders> => {
  try {
    return await apiFetch<AuthProviders>("/api/auth/providers", { quiet: true });
  } catch {
    return { google: true, apple: false };
  }
};

/** POST /v1/me/apple-token — hand the one-time Apple code to the API (enables revoke on delete). */
export const postAppleToken = (authorizationCode: string): Promise<{ ok: true; stored: boolean }> =>
  apiFetch<{ ok: true; stored: boolean }>("/v1/me/apple-token", {
    method: "POST",
    body: { authorizationCode },
    quiet: true,
  });
