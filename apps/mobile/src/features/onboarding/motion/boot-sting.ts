/**
 * Splash sting timing (AMI-190, arch onboarding-v2-motion §3). Pure: no RN imports.
 *
 * The cold-start decision (AMI-177 `resolveFunnelDestination`) runs in parallel with the
 * `splash-sting` clip. Routing waits for both, but the sting can hold routing for at most
 * `STING_TIMEOUT_MS` (clip 1.8 s + load slack). Reduced motion never waits on the sting.
 */
import type { ColdStartDest } from "@/lib/auth/cold-start-route";

/** Ticket cap: route on the clip's end or this timeout, whichever comes first. */
export const STING_TIMEOUT_MS = 2400;

export type StingGate = {
  /** OS Reduce Motion: poster only, never hold routing. */
  readonly reducedMotion: boolean;
  /** `MotionClip.onEnd` fired (video `playToEnd`, or the poster beat when video is missing). */
  readonly stingEnded: boolean;
  /** Time since the sting mounted. */
  readonly elapsedMs: number;
};

/** The sting no longer holds routing. */
export const stingSettled = ({ reducedMotion, stingEnded, elapsedMs }: StingGate): boolean =>
  reducedMotion || stingEnded || elapsedMs >= STING_TIMEOUT_MS;

/** Delay before the sting stops holding routing regardless of the clip. */
export const stingHoldMs = (reducedMotion: boolean): number =>
  reducedMotion ? 0 : STING_TIMEOUT_MS;

/**
 * Boot gate: where to go once the sting settled and the funnel answered, else null (wait).
 * The sting already played here, so a fresh user skips the `/splash` route to welcome.
 */
export const bootRoute = (dest: ColdStartDest | null, gate: StingGate): ColdStartDest | null => {
  if (dest === null || !stingSettled(gate)) return null;
  return dest === "/(onboarding)/splash" ? "/(onboarding)/welcome" : dest;
};
