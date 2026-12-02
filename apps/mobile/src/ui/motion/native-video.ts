import { requireOptionalNativeModule } from "expo";
import { Image, type ImageSourcePropType } from "react-native";

import { logger } from "@/lib/logger";

type MotionVideoModule = typeof import("./MotionVideo");

let cached: MotionVideoModule | null | undefined;

/**
 * `MotionVideo` (and so `expo-video`) only when the ExpoVideo native module exists.
 * Expo Go 58 ships it; a future standalone binary built without it gets posters, not a crash.
 */
export const loadMotionVideo = (): MotionVideoModule | null => {
  if (cached !== undefined) return cached;
  if (!requireOptionalNativeModule("ExpoVideo")) {
    logger.warn("motion", { error: "ExpoVideo native module missing, posters only" });
    cached = null;
    return cached;
  }
  try {
    // Lazy on purpose: a static import evaluates expo-video at boot and throws without the module.
    cached = require("./MotionVideo") as MotionVideoModule;
  } catch (error: unknown) {
    logger.warn("motion", { error: error instanceof Error ? error.message : String(error) });
    cached = null;
  }
  return cached;
};

/**
 * Warm posters before a motion screen mounts (e.g. on the previous quiz step) so the first
 * frame is the poster, never an empty card. Video loads on mount with the poster covering it.
 */
export const preloadMotion = async (posters: readonly ImageSourcePropType[]): Promise<void> => {
  const uris = posters
    .map((poster) => Image.resolveAssetSource(poster)?.uri)
    .filter((uri): uri is string => typeof uri === "string" && /^https?:/.test(uri));
  await Promise.all(uris.map((uri) => Image.prefetch(uri).catch(() => false)));
};
