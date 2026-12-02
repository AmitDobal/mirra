/**
 * Rest countdown driven by an end timestamp, so it keeps time across background /
 * foreground (a 1 s interval alone stops while the app is suspended). Pure: node tests drive it.
 */
export type RestState = {
  /** Epoch ms when rest ends; null = not resting (idle shows the full prescription). */
  readonly endsAt: number | null;
  /** Seconds left while paused (countdown frozen); null when running. */
  readonly frozenSec: number | null;
  /** Prescription this rest started with (the ring fills against it), 0 when idle. */
  readonly totalSec: number;
  /** Rest ended early by the user (ring tap): shows `GO` like a finished countdown. */
  readonly skipped: boolean;
};

export const IDLE_REST: RestState = { endsAt: null, frozenSec: null, totalSec: 0, skipped: false };

/** Whole seconds left (rounded up), 0 once ended. Idle = `idleSec`. */
export const restRemaining = (s: RestState, now: number, idleSec: number): number => {
  if (s.skipped) return 0;
  if (s.frozenSec !== null) return s.frozenSec;
  if (s.endsAt === null) return Math.max(0, idleSec);
  return Math.max(0, Math.ceil((s.endsAt - now) / 1000));
};

/** Start a rest of `sec` seconds; a zero / negative prescription goes straight to `GO`. */
export const startRest = (now: number, sec: number): RestState => {
  const total = Math.max(0, Math.round(sec));
  return { endsAt: now + total * 1000, frozenSec: null, totalSec: total, skipped: false };
};

/** Freeze the countdown on pause. Idle and skipped stay as they are. */
export const pauseRest = (s: RestState, now: number): RestState =>
  s.endsAt === null || s.frozenSec !== null || s.skipped
    ? s
    : { ...s, endsAt: null, frozenSec: restRemaining(s, now, 0) };

/** Resume after pause: continue from the frozen seconds. */
export const resumeRest = (s: RestState, now: number): RestState =>
  s.frozenSec === null ? s : { ...s, endsAt: now + s.frozenSec * 1000, frozenSec: null };

/** User ends rest early (tap the ring). Idle has nothing to skip. */
export const skipRest = (s: RestState): RestState =>
  s.endsAt === null && s.frozenSec === null ? s : { ...s, endsAt: null, frozenSec: null, skipped: true };

/** True while a countdown is running or frozen above zero (a skip target). */
export const isResting = (s: RestState, now: number): boolean =>
  !s.skipped && (s.endsAt !== null || s.frozenSec !== null) && restRemaining(s, now, 0) > 0;

/** Ring fill 0..100: full at the start of rest, empty at GO. Idle = full. */
export const restPct = (left: number, total: number): number =>
  total <= 0 ? 0 : Math.min(100, Math.max(0, (left / total) * 100));

/** `REST` while counting or idle, `GO` once the countdown reached zero (or was skipped). */
export const restWord = (s: RestState, left: number): "REST" | "GO" =>
  s.skipped || (left === 0 && (s.endsAt !== null || s.frozenSec !== null)) ? "GO" : "REST";
