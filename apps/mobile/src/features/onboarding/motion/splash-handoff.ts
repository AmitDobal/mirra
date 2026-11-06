/**
 * S01c splash layout + clip → live Volt hand-off (AMI-197, arch onboarding-v3-volt §4.3).
 * Pure: no RN imports. Numbers come from motion/volt-splash/index.html (720 px canvas,
 * 2.4 px/pt, Volt lg body base at 415 px, centred; MIRRA wordmark box at 511 px, 82 px tall)
 * so the live Volt and wordmark land on exactly the pixels of the clip's last frame.
 */
import { VOLT_SIZES, voltBodyFrame, voltBox } from "../../volt/volt-geometry";

const PX_PER_PT = 2.4;
/** Clip slot (pt): 720 px / 2.4. */
export const SPLASH_SLOT = 720 / PX_PER_PT;
const BODY_BASE = 415 / PX_PER_PT;
const BODY_CX = 360 / PX_PER_PT;
const WORDMARK_TOP = 511 / PX_PER_PT;
export const SPLASH_WORDMARK_LINE = 82 / PX_PER_PT;
/** Stitch s01c: Volt's top at 287 of 844 pt. */
const VOLT_TOP_FRACTION = 287 / 844;
/** Clip → live crossfade (ms). */
export const HANDOFF_FADE_MS = 160;

export type Rect = { readonly left: number; readonly top: number; readonly width: number; readonly height: number };

export type SplashLayout = {
  /** The 300 pt clip slot. */
  readonly slot: Rect;
  /** Box of `<Volt size="lg">` so its body sits on the clip's last-frame body. */
  readonly volt: Rect;
  /** Wordmark text box (full slot width, centred text). */
  readonly wordmark: Rect;
};

export const splashLayout = (window: { readonly width: number; readonly height: number }): SplashLayout => {
  const lg = VOLT_SIZES.lg;
  const body = voltBodyFrame(lg);
  const box = voltBox(lg);
  const bodyTopInSlot = BODY_BASE - body.height;
  const slotTop = Math.round(window.height * VOLT_TOP_FRACTION - bodyTopInSlot);
  const slotLeft = (window.width - SPLASH_SLOT) / 2;
  return {
    slot: { left: slotLeft, top: slotTop, width: SPLASH_SLOT, height: SPLASH_SLOT },
    volt: {
      left: slotLeft + BODY_CX - (body.left + body.width / 2),
      top: slotTop + BODY_BASE - (body.top + body.height),
      width: box,
      height: box,
    },
    wordmark: { left: slotLeft, top: slotTop + WORDMARK_TOP, width: SPLASH_SLOT, height: SPLASH_WORDMARK_LINE },
  };
};

/**
 * Hand-off phases: `clip` (video playing / holding) → `live` (live Volt + wordmark shown
 * under the clip, clip fading out) → `done` (clip unmounted). Token-guarded: a callback
 * carrying a stale token (e.g. a late `onFirstFrame` / `onEnd` after unmount) is ignored.
 */
export type HandoffPhase = "clip" | "live" | "done";
export type Handoff = { readonly phase: HandoffPhase; readonly token: number };

export const HANDOFF_START: Handoff = { phase: "clip", token: 0 };

/** Clip reached its last frame (= Volt idle): show the live layer, start the crossfade. */
export const clipEnded = (h: Handoff, token: number): Handoff =>
  h.token !== token || h.phase !== "clip" ? h : { phase: "live", token: h.token + 1 };

/** Crossfade finished: unmount the clip. Never goes back to `clip`. */
export const fadeDone = (h: Handoff, token: number): Handoff =>
  h.token !== token || h.phase !== "live" ? h : { phase: "done", token: h.token + 1 };
