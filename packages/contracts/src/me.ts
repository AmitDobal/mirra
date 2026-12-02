import { z } from "zod";

import { OnboardingPreferencesSchema, OnboardingProfileSchema } from "./onboarding";

export const EntitlementStatusSchema = z.enum([
  "trial",
  "active",
  "expired",
  "grace",
  "none",
]);

export const MeUserSchema = z.object({
  id: z.string(),
  email: z.string().email().nullable(),
  name: z.string().nullable(),
  image: z.string().nullable(),
});

/** Thin Better Auth account link — `providerId` only (google | apple | credential…). */
export const MeAccountSchema = z.object({
  providerId: z.string().min(1),
});

export const MeEntitlementSchema = z.object({
  status: EntitlementStatusSchema,
  expiresAt: z.number().int().nullable(),
  productId: z.string().nullable(),
});

/** GET /v1/me — auth user + profile/prefs + entitlement + linked providers. */
export const MeResponseSchema = z.object({
  user: MeUserSchema,
  profile: OnboardingProfileSchema.nullable(),
  preferences: OnboardingPreferencesSchema.nullable(),
  entitlement: MeEntitlementSchema,
  onboardingCompleted: z.boolean(),
  /** Linked auth providers; empty when none (dev header users). */
  accounts: z.array(MeAccountSchema).default([]),
});

export type MeResponse = z.infer<typeof MeResponseSchema>;
export type MeUser = z.infer<typeof MeUserSchema>;
export type MeAccount = z.infer<typeof MeAccountSchema>;
export type EntitlementStatus = z.infer<typeof EntitlementStatusSchema>;

/** DELETE /v1/me — hard-delete the signed-in account and all personal data. */
export const DeleteMeResponseSchema = z.object({ ok: z.literal(true) });
export type DeleteMeResponse = z.infer<typeof DeleteMeResponseSchema>;

/** GET /api/auth/providers — which sign-in buttons the app may show (no secrets). */
export const AuthProvidersResponseSchema = z.object({
  google: z.boolean(),
  apple: z.boolean(),
});
export type AuthProvidersResponse = z.infer<typeof AuthProvidersResponseSchema>;

/**
 * POST /v1/me/apple-token — one-time Apple `authorizationCode` from the native
 * sheet. The API exchanges it for a refresh token so account deletion can revoke it.
 */
export const AppleTokenBodySchema = z.object({
  authorizationCode: z.string().min(8).max(4096),
});
export type AppleTokenBody = z.infer<typeof AppleTokenBodySchema>;
export const AppleTokenResponseSchema = z.object({ ok: z.literal(true), stored: z.boolean() });
export type AppleTokenResponse = z.infer<typeof AppleTokenResponseSchema>;
