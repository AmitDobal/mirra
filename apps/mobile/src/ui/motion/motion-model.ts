/**
 * Pure motion rules (arch onboarding-v2-motion §4.2, §5). No RN import so node tests run it.
 */

/** Poster fade after the first video frame renders. */
export const POSTER_FADE_MS = 150;
/** Once-clips under reduced motion / no player still call `onEnd` after this beat. */
export const POSTER_HOLD_MS = 600;

export type ClipMode = "video" | "poster";

export type ClipModeInput = {
  /** `requireOptionalNativeModule("ExpoVideo")` resolved and the JS module loaded. */
  readonly nativeAvailable: boolean;
  /** OS Reduce Motion (iOS) / Remove animations (Android). */
  readonly reducedMotion: boolean;
  /** Player reported an error (status "error") or the view threw. */
  readonly failed: boolean;
};

/** Video only when the module exists, the user allows motion, and nothing failed. */
export const clipMode = ({ nativeAvailable, reducedMotion, failed }: ClipModeInput): ClipMode =>
  nativeAvailable && !reducedMotion && !failed ? "video" : "poster";

export type PlayInput = {
  readonly mode: ClipMode;
  /** Caller intent (`playing` prop, default true = autoplay). */
  readonly playing: boolean;
  /** Screen focused in the navigator. */
  readonly focused: boolean;
  /** AppState is "active". */
  readonly appActive: boolean;
};

/** A clip plays only while wanted, on screen, and in the foreground. */
export const shouldPlay = ({ mode, playing, focused, appActive }: PlayInput): boolean =>
  mode === "video" && playing && focused && appActive;

/**
 * Poster-only clips that would have ended (once, not loop) still report `onEnd`,
 * so flows that wait on a sting never stall. Returns the delay, or null for none.
 */
export const posterEndDelay = (mode: ClipMode, loop: boolean, playing: boolean): number | null =>
  mode === "poster" && !loop && playing ? POSTER_HOLD_MS : null;

/** §5 content entrance: 8 pt rise, 240 ms, 30 ms stagger, first 6 items only. */
export const ENTRANCE = { rise: 8, durationMs: 240, staggerMs: 30, maxItems: 6 } as const;

/** Delay for item `index`, or null when it should not animate (reduced motion / past cap). */
export const entranceDelay = (index: number, reducedMotion: boolean): number | null => {
  if (reducedMotion || index < 0 || index >= ENTRANCE.maxItems) return null;
  return Math.floor(index) * ENTRANCE.staggerMs;
};
