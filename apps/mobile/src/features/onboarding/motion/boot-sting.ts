/**
 * Splash sting timing (AMI-190, AMI-197; arch onboarding-v3-volt §2 s01c). Pure: no RN imports.
 *
 * The cold-start decision (AMI-177 `resolveFunnelDestination`) runs in parallel with the
 * `volt-splash` clip.
 * - First run (decision = splash / welcome): the full sting plays. Routing waits for the
 *   clip's end, at most `STING_TIMEOUT_MS`.
 * - Returning users (any other decision): route as soon as the decision is ready. The
 *   sting never holds them, so its share of the wait is 0 and always ≤ `RETURNING_STING_MAX_MS`.
 * - Reduced motion: never waits on the sting.
 */
import type { ColdStartDest } from "@/lib/auth/cold-start-route";

/** First-run cap: route on the clip's end or this timeout, whichever comes first. */
export const STING_TIMEOUT_MS = 2400;
/** r5 sting: the wordmark starts once Volt has landed (420 ms) plus one quick beat (160 ms). */
export const SPLASH_WORDMARK_DELAY_MS = 420 + 160;
/** r5 sting length: Volt in, wordmark in (160 ms), one quick hold (160 ms). Well under the cap. */
export const SPLASH_STING_MS = SPLASH_WORDMARK_DELAY_MS + 160 + 160;
/** PM cap for returning users: the sting may never hold them longer than this. */
export const RETURNING_STING_MAX_MS = 1000;

export type StingGate = {
  /** OS Reduce Motion: poster only, never hold routing. */
  readonly reducedMotion: boolean;
  /** `MotionClip.onEnd` fired (video `playToEnd`, or the poster beat when video is missing). */
  readonly stingEnded: boolean;
  /** Time since the sting mounted. */
  readonly elapsedMs: number;
};

/** The decision sends a fresh user to the brand flow: they get the full sting. */
export const isFirstRun = (dest: ColdStartDest): boolean =>
  dest === "/(onboarding)/splash" || dest === "/(onboarding)/welcome";

/** The full (first-run) sting no longer holds routing. */
export const stingSettled = ({ reducedMotion, stingEnded, elapsedMs }: StingGate): boolean =>
  reducedMotion || stingEnded || elapsedMs >= STING_TIMEOUT_MS;

/** Delay before the full sting stops holding routing regardless of the clip. */
export const stingHoldMs = (reducedMotion: boolean): number =>
  reducedMotion ? 0 : STING_TIMEOUT_MS;

/** Video load slack: the timeout clock starts at the first frame, but no later than this. */
export const STING_LOAD_CAP_MS = 1000;

/**
 * When (ms after mount) the full sting stops holding routing. The 2.4 s timeout counts from
 * the clip's first frame, so a slow decoder start does not cut the sting before Volt forms;
 * the start is capped at `STING_LOAD_CAP_MS`. Before any frame: 2.4 s from mount.
 */
export const stingDeadlineMs = (reducedMotion: boolean, firstFrameMs: number | null): number => {
  if (reducedMotion) return 0;
  if (firstFrameMs === null) return STING_TIMEOUT_MS;
  return Math.min(Math.max(0, firstFrameMs), STING_LOAD_CAP_MS) + STING_TIMEOUT_MS;
};

/**
 * Boot gate: where to go once the funnel answered (and, for a first run, the sting
 * settled), else null (wait). The sting already played here, so a fresh user skips the
 * `/splash` route to welcome.
 */
export const bootRoute = (dest: ColdStartDest | null, gate: StingGate): ColdStartDest | null => {
  if (dest === null) return null;
  if (isFirstRun(dest) && !stingSettled(gate)) return null;
  return dest === "/(onboarding)/splash" ? "/(onboarding)/welcome" : dest;
};
