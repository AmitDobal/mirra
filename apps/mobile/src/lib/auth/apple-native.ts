import { requireOptionalNativeModule } from "expo";

type AppleAuthModule = typeof import("expo-apple-authentication");

let cached: AppleAuthModule | null | undefined;

/**
 * Lazy, crash-proof access to `expo-apple-authentication`.
 * An OTA update can land on a binary built before this native dep existed
 * (runtimeVersion = sdkVersion); importing the package there would touch a
 * missing native view. Probe the module first; `null` = Apple unavailable.
 */
export const loadAppleAuth = (): AppleAuthModule | null => {
  if (cached !== undefined) return cached;
  try {
    cached = requireOptionalNativeModule("ExpoAppleAuthentication")
      ? (require("expo-apple-authentication") as AppleAuthModule)
      : null;
  } catch {
    cached = null;
  }
  return cached;
};
