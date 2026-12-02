/**
 * Rest countdown driven by an end timestamp, so it keeps time across background /
 * foreground (a 1 s interval alone stops while the app is suspended). Pure: node tests drive it.
 */
export type RestState = {
  /** Epoch ms when rest ends; null = not resting (idle shows the full prescription). */
  readonly endsAt: number | null;
  /** Seconds left while paused (countdown frozen); null when running. */
  readonly frozenSec: number | null;
};

export const IDLE_REST: RestState = { endsAt: null, frozenSec: null };

/** Whole seconds left (rounded up), 0 once ended. Idle = `idleSec`. */
export const restRemaining = (s: RestState, now: number, idleSec: number): number => {
  if (s.frozenSec !== null) return s.frozenSec;
  if (s.endsAt === null) return idleSec;
  return Math.max(0, Math.ceil((s.endsAt - now) / 1000));
};

export const startRest = (now: number, sec: number): RestState => ({
  endsAt: now + sec * 1000,
  frozenSec: null,
});

/** Freeze the countdown on pause. */
export const pauseRest = (s: RestState, now: number, idleSec: number): RestState =>
  s.endsAt === null || s.frozenSec !== null
    ? s
    : { endsAt: null, frozenSec: restRemaining(s, now, idleSec) };

/** Resume after pause: continue from the frozen seconds. */
export const resumeRest = (s: RestState, now: number): RestState =>
  s.frozenSec === null ? s : { endsAt: now + s.frozenSec * 1000, frozenSec: null };

/** Ring fill 0..100: full at the start of rest, empty at GO. Idle = full. */
export const restPct = (left: number, total: number): number =>
  total <= 0 ? 0 : Math.min(100, Math.max(0, (left / total) * 100));

/** `REST` while counting or idle, `GO` once the countdown reached zero. */
export const restWord = (s: RestState, left: number): "REST" | "GO" =>
  left === 0 && (s.endsAt !== null || s.frozenSec !== null) ? "GO" : "REST";
